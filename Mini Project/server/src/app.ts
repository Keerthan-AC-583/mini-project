import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import studentRoutes from './routes/studentRoutes';
import communityRoutes from './routes/communityRoutes';
import companyRoutes from './routes/companyRoutes';
import roadmapRoutes from './routes/roadmapRoutes';
import placementRoutes from './routes/placementRoutes';
import resourceRoutes from './routes/resourceRoutes';
import adminRoutes from './routes/adminRoutes';
import messageRoutes from './routes/messageRoutes';
import jobRoutes from './routes/jobRoutes';
import mentorshipRoutes from './routes/mentorshipRoutes';
import searchRoutes from './routes/searchRoutes';
import notificationRoutes from './routes/notificationRoutes';
import questionRoutes from './routes/questionRoutes';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './docs/swaggerSpec';
import { errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';

dotenv.config();

const app: Application = express();

// Security and utility middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global API rate limiter
app.use('/api', apiLimiter);

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    platform: 'Campus Connect - BMS College of Engineering',
    college: 'BMSCE Bengaluru',
    timestamp: new Date().toISOString(),
  });
});

// OpenAPI / Swagger Documentation
app.get('/api/docs.json', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Campus Connect (BMSCE) API Documentation',
  customCss: '.swagger-ui .topbar { display: none }',
}));

// Mount modular routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/posts', communityRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/placements', placementRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/mentorship', mentorshipRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/questions', questionRoutes);

// Centralized error handler
app.use(errorHandler);

export default app;
