import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import cors from 'cors';
import errorHandler from './middleware/errorHandler.js';
import connectDB from './config/db.js';
import ideaRouter from './routes/ideaRoutes.js';
import authRouter from './routes/authRoutes.js';
import cookieParser from 'cookie-parser';

const PORT = process.env.PORT || 8000;
const app = express();

// Connect to MongoDB
connectDB();

// middleware
app.use(cors());
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Hello' });
});

// Idea Routes
app.use('/api/ideas', ideaRouter);
app.use('/api/auth', authRouter);

// 404
app.use((req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
});

// Error Handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`server listening on port ${PORT}`);
});
