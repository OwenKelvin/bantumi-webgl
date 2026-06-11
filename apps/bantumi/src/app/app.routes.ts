import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./lobby/lobby.component').then(m => m.LobbyComponent),
  },
  {
    path: 'local',
    loadComponent: () => import('./game-board/game-board.component').then(m => m.GameBoardComponent),
  },
  {
    path: 'game/:id',
    loadComponent: () => import('./game-board/game-board.component').then(m => m.GameBoardComponent),
  },
];
