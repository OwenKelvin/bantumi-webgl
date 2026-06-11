import { Injectable, signal } from '@angular/core';

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

@Injectable({ providedIn: 'root' })
export class PlayerIdService {
  private readonly STORAGE_KEY = 'bantumi_player_id';
  readonly playerId = signal<string>(this.loadOrCreate());

  private loadOrCreate(): string {
    if (typeof window === 'undefined') return '';
    const existing = localStorage.getItem(this.STORAGE_KEY);
    if (existing) return existing;
    const fresh = generateUUID();
    localStorage.setItem(this.STORAGE_KEY, fresh);
    return fresh;
  }
}
