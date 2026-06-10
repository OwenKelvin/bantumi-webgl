import { Component } from '@angular/core';
import { GameBoardComponent } from './game-board/game-board.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [GameBoardComponent],
  template: `
    <div class="w-screen h-screen overflow-hidden bg-[#1A120B]">
      <app-game-board />
    </div>
  `,
})
export class App {
  protected title = 'bantumi';
}
