import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import { makeMove, getGame } from './game.service';

let ioInstance: SocketServer | null = null;

export function getIo(): SocketServer | null {
  return ioInstance;
}

export function initSocket(server: HttpServer): SocketServer {
  const io = new SocketServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance = io;

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('join-room', async (gameId: string) => {
      socket.join(gameId);
      const game = await getGame(gameId);
      if (game) {
        socket.emit('state-update', game);
      }
    });

    socket.on('move', async ({ gameId, player, pitIndex, playerId }: { gameId: string; player: 1 | 2; pitIndex: number; playerId?: string }) => {
      const game = await makeMove(gameId, player, pitIndex, playerId);
      if (game) {
        io.to(gameId).emit('state-update', game);
        if (game.isGameOver) {
          io.to(gameId).emit('game-over', {
            gameId,
            winner: game.scores[1] > game.scores[2] ? 1 : game.scores[2] > game.scores[1] ? 2 : null,
            scores: game.scores,
          });
        }
      }
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
}
