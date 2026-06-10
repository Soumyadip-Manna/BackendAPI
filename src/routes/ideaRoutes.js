import { Router } from 'express';
import Idea from '../models/Idea.js';

const router = Router();

// @route        GET /api/ideas
// @description  Get all ideas
// @access       Public
router.get('/', async (req, res, next) => {
  try {
    const ideas = await Idea.find({});
    res.status(200).json(ideas);
  } catch (err) {
    console.log(err.message);
    next(err);
  }
});

export default router;
