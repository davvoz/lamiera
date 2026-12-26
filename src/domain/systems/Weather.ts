import { WEATHER } from '../../config/balance';
import type { World } from '../World';

export type WeatherState = 'clear' | 'rain' | 'fog';

export class Weather {
  state: WeatherState = 'clear';
  until = 26;
  get wind(): number { return this.gust; }
  private gust = 0.6;

  update(world: World, dt: number): void {
    const t = world.clock.hours;
    const base = this.state === 'rain' ? 0.85 : 0.55;
    this.gust += (base + Math.sin(t * 3.1) * 0.25 + Math.sin(t * 7.7) * 0.15 - this.gust) * Math.min(1, dt);
    if (t < this.until) return;
    const options = WEATHER.states.filter(([state]) => state !== this.state);
    const [state, , min, max] = world.rng.weighted(options, (option) => option[1]);
    this.state = state;
    this.until = t + world.rng.range(min, max);
    world.events.emit('weather', { state });
  }

  /** Some hordes bring their own weather. */
  impose(world: World, state: WeatherState, hours: number): void {
    this.until = world.clock.hours + hours;
    if (this.state === state) return;
    this.state = state;
    world.events.emit('weather', { state });
  }
}
