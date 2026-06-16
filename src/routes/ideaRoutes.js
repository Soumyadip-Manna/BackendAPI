import { Router } from 'express';
import Idea from '../models/Idea.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// @route        GET /api/ideas
// @description  Get all ideas
// @access       Public
// @query        _limit (optional limit for number of ideas returned)
router.get('/', async (req, res, next) => {
  try {
    const limit = parseInt(req.query._limit);
    const query = Idea.find().sort({ createdAt: -1 });

    if (!isNaN(limit)) {
      query.limit(limit);
    }

    const ideas = await query.exec();
    res.status(200).json({ success: true, data: ideas });
  } catch (err) {
    next(err);
  }
});

// @route         GET /api/ideas/:id
// @description   Get a single idea
// @access        Public
router.get('/:id', validateObjectId, async (req, res, next) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) {
      res.status(404);
      throw new Error('Idea not found');
    }
    res.status(200).json({ success: true, data: idea });
  } catch (err) {
    next(err);
  }
});

// @route         POST /api/ideas
// @description   Create new idea
// @access        Public
router.post('/', protect, async (req, res, next) => {
  try {
    const { title, summary, description, tags } = req.body || {};

    // normalizedTags
    const normalizedTags =
      typeof tags === 'string'
        ? tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)
        : Array.isArray(tags)
          ? tags
          : [];

    if (!title?.trim() || !summary?.trim() || !description?.trim()) {
      res.status(400); // Bad request
      throw new Error('Title, summary, and description are required');
    }

    const newIdea = new Idea({
      title,
      summary,
      description,
      tags: normalizedTags,
      user: req.user._id,
    });

    const savedIdea = await newIdea.save();

    res.status(201).json({ success: true, data: savedIdea });
  } catch (err) {
    next(err);
  }
});

// @route         PUT /api/ideas
// @description   Update an Idea
// @access        Private
router.put('/:id', protect, validateObjectId, async (req, res, next) => {
  try {
    const { id } = req.params;

    const idea = await Idea.findById(id);

    if (!idea) {
      res.status(404);
      throw new Error('Idea not found');
    }

    // Check ownership
    if (idea.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this idea');
    }

    const { title, summary, description, tags } = req.body || {};

    if (!title || !summary || !description) {
      res.status(400);
      throw new Error('Title, summary, and description are required');
    }

    // normalizedTags
    const normalizedTags =
      typeof tags === 'string'
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : Array.isArray(tags)
          ? tags
          : [];

    idea.title = title;
    idea.summary = summary;
    idea.description = description;
    idea.tags = normalizedTags;

    const updatedIdea = await idea.save();

    res.status(200).json({ success: true, data: updatedIdea });
  } catch (err) {
    next(err);
  }
});

// @route         DELETE /api/ideas/:id
// @description   Delete an Idea
// @access        Private
router.delete('/:id', protect, validateObjectId, async (req, res, next) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) {
      res.status(404);
      throw new Error('Idea not found');
    }

    // Authorization - check if user owns idea
    if (idea.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not Authorized to delete this idea');
    }

    await idea.deleteOne();
    res.status(200).json({ success: true, message: 'Idea deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
