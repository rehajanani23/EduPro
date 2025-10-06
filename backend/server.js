// server.js
import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const app = express();
dotenv.config();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI);

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String
});
const User = mongoose.model('User', userSchema);

const lessonSchema = new mongoose.Schema({
  title: String,
  content: String
});
const courseSchema = new mongoose.Schema({
  title: String,
  description: String,
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lessons: [lessonSchema]
});
const Course = mongoose.model('Course', courseSchema);

const progressSchema = new mongoose.Schema({
  userId: String,
  courseId: String,
  completedLessons: [String]
});
const Progress = mongoose.model('Progress', progressSchema);

const quizSchema = new mongoose.Schema({
  lessonId: String,
  questions: [
    {
      question: String,
      options: [String],
      answer: String
    }
  ]
});
const Quiz = mongoose.model('Quiz', quizSchema);

const commentSchema = new mongoose.Schema({
  lessonId: String,
  text: String,
  user: String,
  replies: [String]
});
const Comment = mongoose.model('Comment', commentSchema);

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(403).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(403).json({ error: 'Invalid token' });
  }
};

app.post('/api/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = new User({ name, email, password: hashedPassword, role });
  await user.save();
  res.json({ message: 'Registered' });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Invalid' });
  const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, process.env.JWT_SECRET);
  res.json({ token, user });
});

app.get('/api/courses', async (req, res) => {
  const courses = await Course.find().populate('instructor', 'name');
  res.json(courses);
});

app.post('/api/enroll/:id', auth, async (req, res) => {
  // Just return success for now, can store enrollments later
  res.json({ message: 'Enrolled!' });
});

app.post('/api/progress/:id', auth, async (req, res) => {
  const { lessonId } = req.body;
  const { id: courseId } = req.params;
  const existing = await Progress.findOne({ userId: req.user.id, courseId });
  if (existing) {
    if (!existing.completedLessons.includes(lessonId)) {
      existing.completedLessons.push(lessonId);
      await existing.save();
    }
    return res.json(existing);
  }
  const progress = new Progress({ userId: req.user.id, courseId, completedLessons: [lessonId] });
  await progress.save();
  res.json(progress);
});

app.get('/api/progress/:id', auth, async (req, res) => {
  const progress = await Progress.findOne({ userId: req.user.id, courseId: req.params.id });
  res.json(progress || {});
});

app.get('/api/quiz/:lessonId', auth, async (req, res) => {
  const quiz = await Quiz.findOne({ lessonId: req.params.lessonId });
  res.json(quiz || {});
});

app.post('/api/quiz/:lessonId/submit', auth, async (req, res) => {
  const { answers } = req.body;
  const quiz = await Quiz.findOne({ lessonId: req.params.lessonId });
  if (!quiz) return res.status(404).json({ error: 'No quiz' });
  let score = 0;
  quiz.questions.forEach((q, i) => {
    if (answers[i] === q.answer) score++;
  });
  res.json({ score, total: quiz.questions.length });
});

app.get('/api/comments/:lessonId', async (req, res) => {
  const comments = await Comment.find({ lessonId: req.params.lessonId });
  res.json(comments);
});

app.post('/api/comments', auth, async (req, res) => {
  const comment = new Comment({ ...req.body, user: req.user.name });
  await comment.save();
  res.json({ message: 'Comment added' });
});

app.listen(5000, () => console.log('Server running on http://localhost:5000'));