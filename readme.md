# SimpleApiDockerDeployment

A secure, containerized REST API acting as a simple database
This project was a way for me to keep practicing during my break and demonstrates good Docker security practices.

## Tools used
- **Backend**: Node.js 22 + Express.js
- **Database**: PostgreSQL 17
- **Cache**: Redis 7 (with cache-aside pattern)
- **Containerization**: Docker + Docker Compose
- **Reverse Proxy**: Nginx Proxy Manager (for HTTPS)
- **Security**: Multi-stage builds, non-root user, read-only filesystem, capability dropping

## Features

- CRUD operations (Create & Read implemented)
- Redis caching on GET requests (60 seconds TTL)
- Automatic database table creation and initialization
- Secure Docker configuration (non-root, read-only, etc.)
- Health checks for database and cache

---

## Prerequisites

- Docker and Docker Compose installed
- Git (optional)

---

### Start using
```bash
cd SimpleAppDockerDeployment
```

Create a .env file as follows
```bash
DB_PASSWORD=dbPassword
REDIS_PASSWORD=redisPassword
```

```bash
docker compose up -d --build
```
### Check if everything is running
```bash
docker compose ps
docker compose logs -f
```
Configure Nginx at URL: http://localhost:81
- Click on add proxy host

- Domain Names : localhost
- Forward Hostname / IP : app
- Forward Port : 3000

- Add SSL if you want (you should do it in a real situation)

### Test 

#### See the databse
```bash
curl.exe http://localhost:3000/api/pokemons
```
#### Adding a new entry to the database
```bash
curl.exe -X POST http://localhost:3000/api/pokemons ` -H "Content-Type: application/json" ` -d '{"pokemonName": "Mewtwo"}'
```
