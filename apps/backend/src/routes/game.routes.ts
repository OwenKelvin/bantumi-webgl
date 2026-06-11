import { Router } from 'express';
import { createGame, getGames, getGame, joinGame, makeMove } from '../services/game.service';

const router = Router();

router.post('/', async (req, res) => {
  const { player1Name } = req.body;
  try {
    const id = await createGame(player1Name);
    res.json({ id });
  } catch (err) {
    console.error('Create game error:', err);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

router.get('/', async (req, res) => {
  const { status } = req.query;
  try {
    const games = await getGames(status as string | undefined);
    res.json(games);
  } catch (err) {
    console.error('List games error:', err);
    res.status(500).json({ error: 'Failed to list games' });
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
  const { player2Name } = req.body;
  try {
    const game = await joinGame(req.params.id, player2Name);
    if (!game) return res.status(400).json({ error: 'Cannot join game' });
    res.json(game);
  } catch (err) {
    console.error('Join game error:', err);
    res.status(500).json({ error: 'Failed to join game' });
  }
});

router.post('/:id/move', async (req, res) => {
  const { player, pitIndex } = req.body;
  try {
    const game = await makeMove(req.params.id, player, pitIndex);
    if (!game) return res.status(400).json({ error: 'Invalid move' });
    res.json(game);
  } catch (err) {
    console.error('Make move error:', err);
    res.status(500).json({ error: 'Failed to make move' });
  }
});

export default router;
