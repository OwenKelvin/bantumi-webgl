import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import gameRoutes from './routes/game.routes';
import { initDb } from './db/connection';
import { initSocket } from './services/socket.service';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/games', gameRoutes);

const port = process.env.PORT || 3333;
const server = createServer(app);

async function start() {
  try {
    await initDb();
    initSocket(server);
    server.listen(port, () => {
      console.log(`Listening at http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
