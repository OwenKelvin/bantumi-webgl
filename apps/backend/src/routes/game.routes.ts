import { Router } from 'express';
import { createGame, getGames, getGame, joinGame, makeMove, getActiveGameForPlayer, forfeitGame } from '../services/game.service';
import { getIo } from '../services/socket.service';

const router = Router();

router.post('/', async (req, res) => {
  const { player1Name, playerId } = req.body;
  try {
    const id = await createGame(player1Name, playerId);
    res.json({ id });
  } catch (err) {
    console.error('Create game error:', err);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

router.get('/', async (req, res) => {
  const { status, excludePlayerId } = req.query;
  try {
    const games = await getGames(status as string | undefined, excludePlayerId as string | undefined);
    res.json(games);
  } catch (err) {
    console.error('List games error:', err);
    res.status(500).json({ error: 'Failed to list games' });
  }
});

router.get('/active', async (req, res) => {
  const { playerId } = req.query;
  if (!playerId) return res.status(400).json({ error: 'Missing playerId' });
  try {
    const game = await getActiveGameForPlayer(playerId as string);
    res.json(game || null);
  } catch (err) {
    console.error('Active game error:', err);
    res.status(500).json({ error: 'Failed to get active game' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const game = await getGame(req.params.id);
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json(game);
  } catch (err) {
    console.error('Get game error:', err);
    res.status(500).json({ error: 'Failed to get game' });
  }
});

router.post('/:id/join', async (req, res) => {
  const { player2Name, playerId } = req.body;
  try {
    const game = await joinGame(req.params.id, player2Name, playerId);
    if (!game) return res.status(400).json({ error: 'Cannot join game' });
    const io = getIo();
    if (io) {
      io.to(req.params.id).emit('state-update', game);
    }
    res.json(game);
  } catch (err) {
    console.error('Join game error:', err);
    res.status(500).json({ error: 'Failed to join game' });
  }
});

router.post('/:id/move', async (req, res) => {
  const { player, pitIndex, playerId } = req.body;
  try {
    const game = await makeMove(req.params.id, player, pitIndex, playerId);
    if (!game) return res.status(400).json({ error: 'Invalid move' });
    res.json(game);
  } catch (err) {
    console.error('Make move error:', err);
    res.status(500).json({ error: 'Failed to make move' });
  }
});

router.post('/:id/forfeit', async (req, res) => {
  const { playerId } = req.body;
  try {
    const game = await forfeitGame(req.params.id, playerId);
    if (!game) return res.status(400).json({ error: 'Cannot forfeit game' });
    const io = getIo();
    if (io) {
      io.to(req.params.id).emit('state-update', game);
      io.to(req.params.id).emit('game-over', {
        gameId: req.params.id,
        winner: game.scores[1] > game.scores[2] ? 1 : game.scores[2] > game.scores[1] ? 2 : null,
        scores: game.scores,
        reason: 'forfeit',
      });
    }
    res.json(game);
  } catch (err) {
    console.error('Forfeit game error:', err);
    res.status(500).json({ error: 'Failed to forfeit game' });
  }
});

export default router;
