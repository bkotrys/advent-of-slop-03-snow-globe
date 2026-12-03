import { Park, type Stamp } from './park';
type Pose = 'ready' | 'sweeping' | 'buried' | 'leaving' | 'coffee' | 'returning';
type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  phase: number;
};
export type Weather = 'dusting' | 'storm';

const TAU = Math.PI * 2;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const ease = (t: number) => t * t * (3 - 2 * t);

export class SnowGlobe {
  readonly park: Park;
  private quietUntil = 0;
  private aim = 477;
  private aiming = false;
  private ctx: CanvasRenderingContext2D;
  private flakes: Flake[] = [];
  private pose: Pose = 'ready';
  private poseAt = 0;
  private nextBreak = performance.now() + 45000;
  private grievances = 0;
  private kick = 0;
  private wind = 1;
  private tilt = 0;
  private last = 0;
  private frame = 0;
  private angle = 0;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    private canvas: HTMLCanvasElement,
    private globe: HTMLImageElement,
    private worker: HTMLImageElement,
    private say: (words: string) => void,
    plow: HTMLImageElement,
    award: (stamp: Stamp) => boolean,
    onDuty: (busy: boolean) => void,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.park = new Park(
      plow,
      (words) => {
        this.say(words);
        this.quietUntil = performance.now() + 4400;
        this.nextBreak = performance.now() + 24000;
      },
      award,
      onDuty,
    );
    new ResizeObserver(() => {
      const size = Math.round(
        Math.min(canvas.clientWidth, canvas.clientHeight) * Math.min(devicePixelRatio, 2),
      );
      canvas.width = canvas.height = Math.max(1, size);
      this.paint(performance.now());
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(this.frame);
      if (!document.hidden) {
        this.last = 0;
        this.frame = requestAnimationFrame(this.tick);
      }
    });
    this.frame = requestAnimationFrame(this.tick);
  }

  keyboardAim(delta: number) {
    this.aiming = true;
    this.aim = clamp(this.aim + delta, 200, 800);
  }
  hideAim() {
    this.aiming = false;
  }
  dropAtAim() {
    this.park.drop(this.aim, 510);
  }
  dropAt(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const size = Math.min(box.width, box.height);
    const screenX = ((clientX - box.left - (box.width - size) / 2) * 1000) / size;
    const screenY = ((clientY - box.top - (box.height - size) / 2) * 1000) / size;
    // Undo the same transforms used to draw the tilted miniature.
    const angle = (-this.angle * Math.PI) / 180,
      dx = screenX - 500,
      dy = screenY - 890;
    const x = (500 + dx * Math.cos(angle) - dy * Math.sin(angle) - 68) / 0.864;
    const y = (890 + dx * Math.sin(angle) + dy * Math.cos(angle) - 52) / 0.864;
    if (((x - 500) / 395) ** 2 + ((y - 405) / 400) ** 2 > 1 || y > 685) return false;
    if (this.park.touchedPlow(x, y)) {
      this.park.dispatch();
      return 'goose';
    }
    this.park.drop(x, y);
    return 'drop';
  }

  private routine(words: string) {
    if (performance.now() > this.quietUntil && !this.park.driving) this.say(words);
  }

  setTilt(distance: number) {
    this.tilt = clamp(distance * 0.065, -10, 10);
  }

  shake(weather: Weather, direction: number) {
    const now = performance.now();
    const strong = weather === 'storm';
    this.nextBreak = now + 24000;
    this.kick = strong ? 1 : 0.36;
    this.wind = direction || 1;
    this.park.storm(strong);
    const quantity = this.park.forecast !== 'snow' ? 8 : this.motion.matches ? 18 : strong ? 195 : 45;
    for (let i = 0; i < quantity; i++) {
      this.flakes.push({
        x: rand(220, 810),
        y: rand(560, 675),
        vx: rand(-205, 205) + this.wind * 80,
        vy: strong ? rand(-720, -220) : rand(-230, -80),
        size: rand(1.3, 5.0),
        age: 0,
        life: rand(2.3, strong ? 7 : 3.6),
        phase: rand(0, TAU),
      });
    }
    if (this.flakes.length > 650) this.flakes.splice(0, this.flakes.length - 650);
    if (this.pose === 'leaving' || this.pose === 'coffee') {
      this.say(
        this.park.forecast === 'ducks'
          ? 'Tell the ducks I’m on my break.'
          : 'You know where the shovel is.',
      );
      return;
    }
    if (strong) this.grievances++;
    if (this.grievances >= 3) {
      this.setPose('leaving', now);
      this.say('Your turn. I’m going for coffee.');
    } else if (this.park.forecast !== 'snow') {
      this.setPose('sweeping', now);
      this.quietUntil = now + 4300;
      this.say(
        this.park.forecast === 'ducks'
          ? 'I clear the paths. I do not run a crèche.'
          : 'We ordered grit. Who signed for the pierogi?',
      );
    } else if (strong) {
      this.setPose('buried', now);
      this.say(this.grievances === 1 ? 'I JUST shoveled that.' : 'That was the clean bit.');
    } else {
      this.setPose('sweeping', now);
      this.say('Just a dusting. I’ll get it.');
    }
  }

  private setPose(pose: Pose, now: number) {
    this.pose = pose;
    this.poseAt = now;
  }

  private tick = (now: number) => {
    if (document.hidden) return;
    this.frame = requestAnimationFrame(this.tick);
    if (this.last && now - this.last < 1000 / 40) return;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.06) : 0.025;
    this.last = now;
    const elapsed = (now - this.poseAt) / 1000;
    if (this.pose === 'buried' && elapsed > 2.7) {
      this.setPose('sweeping', now);
      this.routine('Found my shovel. Has anyone seen the path?');
    } else if (this.pose === 'sweeping' && elapsed > 2.8) {
      this.setPose('ready', now);
      this.routine(this.park.messy ? 'I’ll need a bigger shovel.' : 'There. All clear. Again.');
    } else if (this.pose === 'ready' && now > this.nextBreak) {
      this.setPose('leaving', now);
      this.routine(
        this.park.messy
          ? 'I am leaving this with the night shift.'
          : 'A clear path. I’ve earned a coffee.',
      );
    } else if (this.pose === 'leaving' && elapsed > 2.1) {
      this.setPose('coffee', now);
      this.routine('Five minutes. My coffee’s still hot.');
    } else if (this.pose === 'coffee' && elapsed > 9) {
      this.setPose('returning', now);
      this.grievances = 0;
      this.routine('Right then. How bad is it?');
    } else if (this.pose === 'returning' && elapsed > 2.1) {
      this.setPose('ready', now);
      this.nextBreak = now + 45000;
      this.routine('Freshly shoveled. Let’s enjoy the view.');
    }
    for (const f of this.flakes) {
      f.age += dt;
      f.vx += (Math.sin(f.age * 2.8 + f.phase) * 40 - f.vx * 0.65 + this.tilt * 3) * dt;
      f.vy = Math.min(105, f.vy + (116 - f.vy * 0.48) * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < 125 || f.x > 865) f.vx = -f.vx * 0.7;
      if (f.y < 32) {
        f.vy = Math.abs(f.vy) * 0.35;
        f.y = 32;
      }
    }
    this.flakes = this.flakes.filter((f) => f.age < f.life && f.y < 690);
    this.park.update(dt, this.pose === 'ready' || this.pose === 'sweeping', this.motion.matches);
    this.kick *= Math.exp(-dt * 3.1);
    const shakeAngle = this.kick * 10 * Math.sin(now * 0.037) * this.wind;
    this.angle +=
      ((this.motion.matches ? 0 : this.tilt + shakeAngle) - this.angle) * Math.min(1, dt * 17);
    this.paint(now);
  };

  private paint(now: number) {
    const ctx = this.ctx;
    ctx.setTransform(this.canvas.width / 1000, 0, 0, this.canvas.height / 1000, 0, 0);
    ctx.clearRect(0, 0, 1000, 1000);
    ctx.save();
    ctx.translate(500, 903);
    ctx.scale(1, 0.1);
    const shadow = ctx.createRadialGradient(0, 0, 10, 0, 0, 438);
    shadow.addColorStop(0, '#091711aa');
    shadow.addColorStop(1, '#09171100');
    ctx.fillStyle = shadow;
    ctx.fillRect(-438, -438, 876, 876);
    ctx.restore();
    ctx.save();
    ctx.translate(500, 890);
    ctx.rotate((this.angle * Math.PI) / 180);
    ctx.translate(-500, -890);
    ctx.translate(68, 52);
    ctx.scale(0.864, 0.864);
    ctx.drawImage(this.globe, 0, 0, 1000, 1000);
    this.paintCaretaker(now);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(500, 405, 395, 400, 0, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(0, 0, 1000, 685);
    ctx.clip();
    const time = this.motion.matches ? 0 : now / 1000;
    for (let i = 0; i < 21; i++) {
      const x = 124 + ((i * 67) % 752) + Math.sin(time * 0.58 + i) * 10;
      const y = 35 + ((i * 173 + time * (6 + (i % 7))) % 640);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#fffbea';
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + (i % 3) * 0.45, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#fffdf1';
    for (const f of this.flakes) {
      ctx.globalAlpha = Math.min(0.95, (f.life - f.age) * 1.4);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.park.draw(ctx, this.motion.matches);
    if (this.aiming) {
      ctx.strokeStyle = '#fff4c6';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.aim, 350);
      ctx.lineTo(this.aim, 560);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(this.aim, 510, 15, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  private paintCaretaker(now: number) {
    const ctx = this.ctx;
    const elapsed = Math.max(0, (now - this.poseAt) / 1000);
    const walking = this.pose === 'leaving' || this.pose === 'returning';
    let away = this.pose === 'coffee' ? 1 : 0;
    if (walking) {
      const progress = ease(clamp(elapsed / 2.1, 0, 1));
      away = this.pose === 'leaving' ? progress : 1 - progress;
    }
    const active = !this.motion.matches;
    const step = walking && active ? Math.sin(elapsed * 17) : 0;
    const sweep = this.pose === 'sweeping' && active ? Math.sin(elapsed * 8) : 0;
    const buried =
      this.pose === 'buried' ? Math.min(1, elapsed * 5, Math.max(0, (2.7 - elapsed) * 2)) : 0;
    const workerHeight = 143 - away * 73;
    const workerWidth = (workerHeight * this.worker.naturalWidth) / this.worker.naturalHeight;
    const x = 483 - away * 72,
      ground = 655 - away * 112;
    ctx.save();
    ctx.globalAlpha = 1 - away ** 5;
    ctx.fillStyle = '#352f3250';
    ctx.beginPath();
    ctx.ellipse(x + 3, ground, workerWidth * 0.6, 5, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - workerWidth, ground - workerHeight - 45, workerWidth * 2, workerHeight + 47);
    ctx.clip();
    ctx.translate(x, ground + buried * 90 - Math.abs(step) * 2);
    ctx.rotate(((step * 2 + sweep * 3) * Math.PI) / 180);
    ctx.drawImage(this.worker, -workerWidth / 2, -workerHeight, workerWidth, workerHeight);
    this.park.drawHat(ctx, workerHeight);
    ctx.restore();
    ctx.restore();
    if (buried > 0) {
      ctx.fillStyle = '#e9e7e2';
      ctx.beginPath();
      ctx.ellipse(x, ground - 1, workerWidth * 0.6 * buried, 10 * buried, 0, 0, TAU);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(516, 648);
    ctx.rotate(-0.07 + sweep * 0.34);
    if (this.pose === 'buried' && active)
      ctx.translate(0, 10 - 14 * Math.sin(Math.min(1, elapsed / 1.6) * Math.PI));
    ctx.fillStyle = '#664529';
    ctx.fillRect(-2, -75, 4, 65);
    ctx.strokeStyle = '#342f2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-6, -83, 12, 9, 2);
    ctx.stroke();
    ctx.fillStyle = '#52616a';
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(9, -15);
    ctx.lineTo(8, -1);
    ctx.quadraticCurveTo(0, 5, -8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (away > 0.12) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (away - 0.12) * 5);
      ctx.translate(466, 634);
      ctx.rotate(-0.09);
      ctx.fillStyle = '#75513b';
      ctx.fillRect(-2, -27, 4, 46);
      ctx.fillStyle = '#efdbab';
      ctx.fillRect(-32, -40, 64, 26);
      ctx.fillStyle = '#483b2b';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOUR TURN', 0, -23);
      ctx.restore();
    }
    if (this.pose === 'coffee') {
      const glow = ctx.createRadialGradient(396, 400, 3, 396, 400, 40);
      glow.addColorStop(0, '#ffe39899');
      glow.addColorStop(1, '#ffbb5100');
      ctx.fillStyle = glow;
      ctx.fillRect(356, 360, 80, 80);
      // A hat and a steaming cup in the warm café window.
      ctx.fillStyle = '#303b37';
      ctx.beginPath();
      ctx.arc(395, 404, 8, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#c77840';
      ctx.fillRect(391, 405, 9, 5);
      ctx.fillStyle = '#fff4d9';
      ctx.fillRect(404, 405, 7, 5);
      ctx.strokeStyle = '#fff8ddbb';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(408, 402);
      ctx.quadraticCurveTo(404, 397, 408 + (active ? Math.sin(now * 0.003) * 2 : 0), 393);
      ctx.stroke();
    }
  }
}
