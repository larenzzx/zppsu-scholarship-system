import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import routes from './routes';
import errorHandler from './middlewares/errorHandler';

const app = express();

// Hosted behind proxies (Vercel rewrite + Render): how many hops to trust, so rate limits see each user's real IP.
// Unset locally, so localhost behaves as before. See HOSTING_GUIDE.md.
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);

// Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
const isProduction = process.env.NODE_ENV === 'production';
const allowLanOrigins = !isProduction || process.env.ALLOW_LAN_ORIGINS === 'true';
const configuredOrigin = isProduction
  ? (process.env.FRONTEND_URL || 'https://your-production-url.vercel.app')
  : 'http://localhost:5173';

const LAN_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser clients (curl/mobile proxies) or exact configured origin
    if (!origin || origin === configuredOrigin) {
      return callback(null, true);
    }
    if (allowLanOrigins && LAN_ORIGIN_REGEX.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
}));
app.use(express.json()); // Parse JSON payloads
app.use(cookieParser()); // Parse cookies
app.use(express.urlencoded({ extended: true }));

// API Routes (uploaded files are served only through the admin-only /api/files route)
app.use('/api', routes);

// 404 handler for unknown routes
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

// Global Error Handler
app.use(errorHandler);

export default app;
