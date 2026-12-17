# API Documentation

## Base URL

Local: http://localhost:5000

## Health Check

### GET /api/health

Checks the availability of the backend
and database connection.

### Successful Response

HTTP 200

{
  "status": "ok",
  "database": "connected"
}

### Database Unavailable

HTTP 503

The response should not expose internal
connection errors or database credentials.