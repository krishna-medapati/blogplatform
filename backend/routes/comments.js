const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const auth = require('../middleware/auth');

router.get('/:postId', async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.postId }).sort({ createdAt: -1 });
    res.json(comments);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:postId', auth, async (req, res) => {
  try {
    const comment = new Comment({
      post: req.params.postId,
      author: req.user.id,
      authorName: req.user.name,
      content: req.body.content
    });
    await comment.save();
    res.status(201).json(comment);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await Comment.findOne({ _id: req.params.id, author: req.user.id });
    if (!comment) return res.status(403).json({ message: 'Not authorized' });
    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
