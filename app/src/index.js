const express = require('express');
const { Pool } = require('pg');
const Redis = require('ioredis');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON bodies
app.use(express.json());

/**
 * PostgreSQL Connection Pool
 * Uses environment variables for secure credential management
 */
const pool = new Pool({
  user: 'pokemon_user',
  host: 'postgres',           // Service name defined in docker-compose.yml
  database: 'pokemon_db',
  password: process.env.DB_PASSWORD,
  port: 5432,
});

/**
 * Redis Client Configuration
 * Used for caching GET requests to improve performance
 */
const redis = new Redis({
  host: 'redis',              // Service name in docker-compose
  port: 6379,
  password: process.env.REDIS_PASSWORD,
  // Retry strategy in case of temporary connection issues
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

/**
 * Cache Middleware (Cache-aside pattern)
 * Checks Redis before hitting the database
 * Stores result for 60 seconds (TTL)
 */
const cacheMiddleware = (keyPrefix) => async (req, res, next) => {
  const cacheKey = `${keyPrefix}:${req.originalUrl}`;

  try {
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      console.log(`[Redis Cache HIT] ${cacheKey}`);
      return res.json(JSON.parse(cachedData));
    }

    // If cache miss, override res.json to save response in Redis after processing
    res.originalJson = res.json;
    res.json = (body) => {
      // Cache the response for 60 seconds
      redis.set(cacheKey, JSON.stringify(body), 'EX', 60);
      console.log(`[Redis Cache MISS] ${cacheKey} → saved for 60s`);
      res.originalJson(body);
    };

    next();
  } catch (err) {
    console.error('[Redis Error]', err.message);
    next(); // Fallback: continue without cache if Redis is unavailable
  }
};

/**
 * GET /api/pokemons
 * Returns all pokemons with Redis caching
 */
app.get('/api/pokemons', cacheMiddleware('pokemons'), async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM pokemons ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/pokemons
 * Creates a new pokemon and invalidates the cache
 */
app.post('/api/pokemons', async (req, res) => {
  const { pokemonName } = req.body;

  if (!pokemonName || typeof pokemonName !== 'string') {
    return res.status(400).json({ error: 'pokemonName is required and must be a string' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO pokemons (pokemonName) VALUES ($1) RETURNING *',
      [pokemonName]
    );

    // Invalidate cache after write operation
    await redis.del('pokemons:/api/pokemons');
    console.log('Cache Invalidation pokemons : /api/pokemons cleared');

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Database error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server and ensure database table exists
app.listen(PORT, async () => {
  console.log(` Secure pokemons API running on https://localhost:${PORT}`);

  try {
    // Create table if it doesn't exist (safe to run on every startup)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pokemons (
        id         SERIAL PRIMARY KEY,
        pokemonName       TEXT NOT NULL,
        catched    BOOLEAN DEFAULT false,
        catchDate  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Database is ready');
  } catch (err) {
    console.error('Failed to initialize database table : ', err);
  }
});