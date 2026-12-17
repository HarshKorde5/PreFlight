# Architecture

## 1. Overview

PreFlight follows a client-server architecture
using the MERN technology stack.

## 2. Technology Stack

### Frontend
- React
- Vite
- React Router
- Axios
- Tailwind CSS 

### Backend
- Node.js
- Express.js
- Mongoose

### Database
- MongoDB Atlas

## 3. Application Structure

### Client Responsibilities
- Render user interfaces.
- Handle client-side routing.
- Communicate with backend APIs.

### Server Responsibilities
- Expose REST API endpoints.
- Validate incoming requests.
- Execute application logic.
- Communicate with MongoDB.

### Database Responsibilities
- Persist application data.
- Support data retrieval and updates.

## 4. Request Flow

1. User interacts with React frontend.
2. Frontend sends an HTTP request using Axios.
3. Express receives the request.
4. Middleware processes the request.
5. Application logic communicates with MongoDB.
6. Backend returns a JSON response.
7. Frontend updates the interface.

## 5. Error Handling Strategy

To be implemented.

## 6. Deployment Architecture

Planned:
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas