import express from "express";
import path from "path";
import * as authRoutesModule from "./routes/authRoutes.js";
import * as todoRoutesModule from "./routes/todoRoutes.js";
import * as authMiddlewareModule from "./middleware/authMiddleware.js";

const app = express();

const authRoutes = authRoutesModule.default || authRoutesModule;
const todoRoutes = todoRoutesModule.default || todoRoutesModule;
const authMiddleware = authMiddlewareModule.default || authMiddlewareModule;

const publicDir = path.join(process.cwd(), "public");

app.use(express.json());
app.use(express.static(publicDir));

app.get("/", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use("/auth", authRoutes);
app.use("/todos", authMiddleware, todoRoutes);

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server has started on port: ${PORT}`);
  });
}

export default app;
