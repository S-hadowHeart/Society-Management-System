const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const env = require('./config/env');
const routes = require('./routes');
const swaggerSpec = require('./docs/swagger');
const { globalLimiter } = require('./middleware/rateLimiter');
const { auditMiddleware } = require('./utils/audit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust the first proxy hop (needed for correct req.ip behind load balancers / Render / Heroku etc.)
app.set('trust proxy', 1);

// --- Security & core middleware ---
app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(auditMiddleware);
app.use('/api', globalLimiter);

// --- Static file serving for uploaded complaint images ---
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// --- API docs ---
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

// --- API routes ---
app.use('/api/v1', routes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Society Management System API',
    docs: '/api-docs',
    health: '/api/v1/health',
  });
});

// --- 404 + error handling (must be last) ---
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
