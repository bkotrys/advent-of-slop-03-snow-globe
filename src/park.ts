export type Forecast = 'snow' | 'pierogi' | 'ducks';
export const stampNames = { hat: 'Chef’s hat', parade: 'Duck marshal', lunch: 'Meals on wheels' };
export type Stamp = keyof typeof stampNames;

type Parcel = {
  kind: Forecast;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  size: number;
  angle: number;
  landed: boolean;
  bounced: boolean;
};
type Crew = { x: number; speed: number; ducks: number; lunch: number; snow: number };
type Caption = { x: number; y: number; text: string; time: number };

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const between = (low: number, high: number) => low + Math.random() * (high - low);
const TAU = 2 * Math.PI;
const stampQuotes: Record<Stamp, string> = {
  hat: 'A pieróg. On my head. Is this how chefs get promoted?',
  parade: 'Three ducklings and he’s already formed a union.',
  lunch: 'Five pierogi. Finally, a road crew that delivers lunch.',
};

function makeSprite(kind: Forecast) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(48, 42);
  if (kind === 'pierogi') {
    const dough = ctx.createLinearGradient(0, -21, 0, 17);
    dough.addColorStop(0, '#fff0a9');
    dough.addColorStop(0.4, '#eebf70');
    dough.addColorStop(1, '#b96e36');
    ctx.fillStyle = dough;
    ctx.strokeStyle = '#92542b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-39, 4);
    ctx.quadraticCurveTo(-16, -38, 14, -22);
    ctx.quadraticCurveTo(30, -18, 40, -1);
    ctx.quadraticCurveTo(28, 18, 0, 20);
    ctx.quadraticCurveTo(-28, 22, -39, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c08745';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = -34 + i * 8.2,
        y = 9 + 9 * Math.sin((i / 8) * Math.PI) - i * 0.65;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff2b1';
    ctx.beginPath();
    ctx.moveTo(-23, -6);
    ctx.quadraticCurveTo(-7, -24, 8, -19);
    ctx.stroke();
  } else if (kind === 'ducks') {
    const rubber = ctx.createLinearGradient(0, -36, 0, 24);
    rubber.addColorStop(0, '#fff388');
    rubber.addColorStop(0.52, '#ffcc31');
    rubber.addColorStop(1, '#d38614');
    ctx.fillStyle = rubber;
    ctx.strokeStyle = '#b47823';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-39, -2);
    ctx.quadraticCurveTo(-31, 6, -15, 1);
    ctx.quadraticCurveTo(-9, -5, 2, -5);
    ctx.arc(12, -16, 16, 2.45, 1.0);
    ctx.quadraticCurveTo(37, 15, 14, 23);
    ctx.quadraticCurveTo(-30, 34, -39, -2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e87e27';
    ctx.beginPath();
    ctx.moveTo(24, -18);
    ctx.quadraticCurveTo(30, -14, 38, -17);
    ctx.quadraticCurveTo(37, -7, 25, -9);
    ctx.fill();
    ctx.fillStyle = '#35322a';
    ctx.beginPath();
    ctx.arc(18, -20, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff7d9';
    ctx.beginPath();
    ctx.arc(19, -21, 1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#df9a18';
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.quadraticCurveTo(-13, 21, 3, 8);
    ctx.stroke();
  } else {
    const ice = ctx.createRadialGradient(-9, -10, 2, 0, 0, 29);
    ice.addColorStop(0, '#fffdf1');
    ice.addColorStop(0.65, '#e9ede6');
    ice.addColorStop(1, '#a1b9ba');
    ctx.fillStyle = ice;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 24, -0.12, 0, TAU);
    ctx.fill();
  }
  return canvas;
}

export class Park {
  forecast: Forecast = 'snow';
  cap: Forecast | null = null;
  private items: Parcel[] = [];
  private caption?: Caption;
  private crew?: Crew;
  private crewClock = 0;
  private hatCooldown = 0;
  private lastCallout = -10;
  private clock = 0;
  private callCount = 0;
  private sprites = {
    snow: makeSprite('snow'),
    pierogi: makeSprite('pierogi'),
    ducks: makeSprite('ducks'),
  };
  constructor(
    private plow: HTMLImageElement,
    private remark: (text: string) => void,
    private award: (stamp: Stamp) => boolean,
    private onDuty: (busy: boolean) => void,
  ) {}

  get messy() {
    return this.items.length > 0;
  }
  get driving() {
    return !!this.crew;
  }
  setForecast(kind: Forecast) {
    if (this.forecast === kind) return;
    this.forecast = kind;
    this.drop(635, 280, false);
    this.remark(
      {
        snow: 'Actual snow? I know the procedure for that.',
        pierogi: 'Which one of you ticked “catering” on the weather form?',
        ducks: 'The spa takes walk-ins. Apparently it takes swim-ins.',
      }[kind],
    );
  }

  drop(x: number, y: number, talk = true) {
    this.spawn(this.forecast, clamp(x, 180, 817), clamp(y - 90, 100, 510), 0, 25);
    if (talk) {
      const word = { snow: 'PLOP!', pierogi: 'PLONK!', ducks: 'QUACK!' }[this.forecast];
      this.bubble(word, x, Math.min(y, 520));
      if (this.clock - this.lastCallout > 2) {
        this.remark(
          {
            snow: 'There’s a whole park, and you picked my path.',
            pierogi: 'Please aim the next course at a plate.',
            ducks: 'Please keep your bath toys on a lead.',
          }[this.forecast],
        );
        this.lastCallout = this.clock;
      }
    }
  }
  storm(strong: boolean) {
    if (strong) this.cap = null;
    const count = this.forecast === 'snow' ? (strong ? 9 : 3) : strong ? 19 : 6;
    for (let i = 0; i < count; i++) {
      this.spawn(
        this.forecast,
        between(220, 765),
        between(145, 480),
        between(-65, 65),
        between(-80, 80),
      );
    }
  }
  private spawn(kind: Forecast, x: number, y: number, vx: number, vy: number) {
    this.items.push({
      kind,
      x,
      y,
      vx,
      vy,
      floor: between(633, 672),
      size: kind === 'snow' ? between(26, 37) : between(44, 59),
      angle: between(-0.4, 0.4),
      bounced: false,
      landed: false,
    });
    if (this.items.length > 90) this.items.shift();
  }
  private bubble(text: string, x: number, y: number) {
    this.caption = { text, x: clamp(x, 275, 730), y: clamp(y, 118, 575), time: 1.4 };
  }
  private unlock(stamp: Stamp) {
    if (this.award(stamp)) {
      this.remark(stampQuotes[stamp]);
      return true;
    }
    return false;
  }

  dispatch() {
    if (this.crew) {
      this.crew.speed = Math.min(this.crew.speed + 48, 265);
      this.bubble('HONK!', this.crew.x, 500);
      this.remark('The horn works. We tested that at six this morning.');
      return;
    }
    this.crew = { x: 236, speed: 145, ducks: 0, lunch: 0, snow: 0 };
    this.crewClock = 0;
    this.onDuty(true);
    const lines = [
      'Dispatch sent a goose. He has his own keys.',
      'That’s Gęś. Senior management.',
      'His driving licence is a piece of bread.',
    ];
    this.remark(lines[this.callCount++ % lines.length]!);
    this.bubble('ON MY WAY!', 275, 480);
  }

  update(dt: number, workerHere: boolean, reduced: boolean) {
    this.clock += dt;
    this.hatCooldown = Math.max(0, this.hatCooldown - dt);
    if (this.caption) this.caption.time -= dt;
    for (const item of this.items) {
      if (item.landed) continue;
      const before = item.y;
      item.vy += dt * (item.kind === 'ducks' ? 280 : 450);
      item.x = clamp(item.x + item.vx * dt, 181, 815);
      item.y += item.vy * dt;
      if (item.kind === 'pierogi' && !reduced) item.angle += dt * (item.vx * 0.034 + 0.5);
      if (
        workerHere &&
        item.vy > 0 &&
        before < 523 &&
        item.y >= 523 &&
        Math.abs(item.x - 477) < 25 &&
        this.hatCooldown === 0
      ) {
        this.cap = item.kind;
        this.hatCooldown = 1;
        item.size = 0;
        if (item.kind === 'pierogi') {
          if (!this.unlock('hat')) this.remark('A second helping? On the hat again?');
        } else
          this.remark(
            item.kind === 'ducks'
              ? 'Apparently I’m the mother duck now.'
              : 'The hat was dry this morning.',
          );
        this.bubble(item.kind === 'pierogi' ? 'SMACZNEGO!' : 'BONK!', 480, 420);
      }
      if (item.y < item.floor) continue;
      item.y = item.floor;
      if (!item.bounced && item.kind !== 'snow') {
        item.vy = -Math.abs(item.vy) * 0.28;
        item.vx *= 0.4;
        item.bounced = true;
      } else {
        item.landed = true;
        item.angle = item.kind === 'pierogi' ? clamp(item.angle, -0.45, 0.45) : 0;
      }
    }
    this.items = this.items.filter((item) => item.size > 0);
    const crew = this.crew;
    if (!crew) return;
    this.crewClock += dt;
    crew.x += crew.speed * dt;
    this.items = this.items.filter((item) => {
      if (item.y < 594 || Math.abs(item.x - (crew.x + 65)) > 46) return true;
      if (item.kind === 'ducks') {
        if (++crew.ducks === 3) {
          this.unlock('parade');
          this.bubble('QUACK QUACK!', crew.x, 460);
        }
      } else if (item.kind === 'pierogi') {
        if (++crew.lunch === 5) {
          this.unlock('lunch');
          this.bubble('LUNCH BREAK!', crew.x, 460);
        }
      } else crew.snow++;
      return false;
    });
    const followers = Math.min(8, crew.ducks);
    if (crew.x > 940 + followers * 27) {
      if (crew.ducks > 0) this.remark(crew.ducks + ' ducks have left for their driving lesson.');
      else if (crew.lunch > 0)
        this.remark(
          'The goose has invoiced us for ' +
            crew.lunch +
            ' dumpling' +
            (crew.lunch === 1 ? '' : 's') +
            '.',
        );
      else
        this.remark(
          crew.snow
            ? 'Path clear. The goose would like a reference.'
            : 'He’s inspected the path and billed us for an hour.',
        );
      this.crew = undefined;
      this.onDuty(false);
    }
  }

  private plowPosition() {
    const x = this.crew?.x ?? 236;
    const approach = clamp((x - 236) / 140, 0, 1);
    const height = 98 + 55 * approach;
    const width = (height * this.plow.naturalWidth) / this.plow.naturalHeight;
    return { x, height, width, bottom: 633 + 38 * approach };
  }

  touchedPlow(x: number, y: number) {
    const plow = this.plowPosition();
    return (
      Math.abs(x - plow.x) < plow.width * 0.45 && y > plow.bottom - plow.height && y < plow.bottom + 6
    );
  }

  draw(ctx: CanvasRenderingContext2D, reduced: boolean) {
    for (const item of this.items) {
      ctx.save();
      ctx.translate(item.x, item.y);
      const bob = !reduced && item.kind === 'ducks' ? Math.sin(this.clock * 3 + item.x) * 0.09 : 0;
      ctx.rotate(item.angle + bob);
      ctx.drawImage(
        this.sprites[item.kind],
        -item.size / 2,
        -item.size * 0.6,
        item.size,
        item.size * 0.83,
      );
      ctx.restore();
    }
    const { x, height, width, bottom } = this.plowPosition();
    const crew = this.crew;
    const bounce = crew && !reduced ? Math.sin(this.crewClock * 23) * 1.8 : 0;
    if (crew) {
      for (let i = 0; i < Math.min(8, crew.ducks); i++) {
        const duckX = x - width * 0.49 - i * 27;
        const bob = reduced ? 0 : Math.abs(Math.sin(this.crewClock * 9 - i)) * 6;
        ctx.drawImage(this.sprites.ducks, duckX - 18, bottom - 29 - bob, 43, 36);
      }
    }
    ctx.drawImage(this.plow, x - width / 2, bottom - height + bounce, width, height);
    const cap = this.caption;
    if (cap && cap.time > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, cap.time * 3);
      ctx.font = 'bold 22px "IBM Plex Mono",monospace';
      const width = ctx.measureText(cap.text).width + 26;
      const y = cap.y - (reduced ? 0 : (1.4 - cap.time) * 10);
      ctx.fillStyle = '#fff2cc';
      ctx.strokeStyle = '#554331';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cap.x - width / 2, y - 28, width, 36, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#463a2a';
      ctx.textAlign = 'center';
      ctx.fillText(cap.text, cap.x, y - 3);
      ctx.restore();
    }
  }
  drawHat(ctx: CanvasRenderingContext2D, height: number) {
    if (this.cap) ctx.drawImage(this.sprites[this.cap], -35, -height - 21, 51, 42);
  }
}
