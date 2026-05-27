const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: 'User already exists' });
    user = new User({ name, email, password });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();
    const token = jwt.sign({ user: { id: user.id, name: user.name } }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: user.name, email: user.email, id: user.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ user: { id: user.id, name: user.name } }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, name: user.name, email: user.email, id: user.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
