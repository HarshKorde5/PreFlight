import express from "express";
import cors from "cors";

import projectRoutes from "./routes/project.routes.js";
import componentRoutes from "./routes/component.routes.js";

import errorMiddleware from "./middleware/error.middleware.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({limit:"100kb"}));

app.get("/api/health", (req, res)=>{
    res.status(200).json({
        success: true,
        message: "PreFlight is running",
    });
});

app.use("/api/projects", projectRoutes);

// Component router has its own /projects and /components prefixes.
app.use("/api", componentRoutes);

app.use(errorMiddleware);

export default app;