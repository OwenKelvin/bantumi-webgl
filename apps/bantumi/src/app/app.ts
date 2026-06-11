import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="w-screen h-screen overflow-hidden bg-[#1A120B]">
      <router-outlet />
    </div>
  `,
})
export class App {
  protected title = 'bantumi';
}
