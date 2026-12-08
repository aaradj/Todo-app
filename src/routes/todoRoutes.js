import express from "express";
import db from "../db.js";

const router = express.Router();

router.get("/", (req, res) => {
  const getTodos = db.prepare("SELECT * FROM todos WHERE user_id=?");
  const todos = getTodos.all(req.userId);
  res.json(todos);
});

router.get("/:id", (req, res) => {
  const { id } = req.params;
  const getTodo = db.prepare("SELECT * FROM todos WHERE id=? AND user_id=?");
  const todo = getTodo.get(id, req.userId);
  if (!todo) {
    return res.status(404).json({ message: "Todo not found" });
  }

  res.json(todo);
});

router.post("/", (req, res) => {
  const { task } = req.body;
  const insertTodo = db.prepare(
    `INSERT INTO todos(user_id, task) VALUES(?, ?)`,
  );
  const result = insertTodo.run(req.userId, task);
  res.json({ id: result.lastInsertRowid, task, completed: 0 });
});

router.put("/:id", (req, res) => {
  const { completed } = req.body;
  const isDone = completed ? 1 : 0;
  const { id } = req.params;

  const updateTodo = db.prepare(
    `UPDATE todos SET completed= ? WHERE id= ? AND user_id= ?`,
  );
  updateTodo.run(isDone, id, req.userId);
  res.json({ message: "Todo updated successfully" });
});

router.put("/modified/:id", (req, res) => {
  const { task } = req.body;
  const value = task ? task : null;
  const { id } = req.params;
  if (!value) {
    return res.status(400).json({ message: "Task is required" });
  }

  const modifyTodo = db.prepare(
    `UPDATE todos SET task= ? WHERE id= ? AND user_id= ?`,
  );
  modifyTodo.run(value, id, req.userId);
  res.json({ message: "Todo modified successfully" });
});

router.delete("/:id", (req, res) => {
  const { id } = req.params;
  const deleteTodo = db.prepare(`DELETE FROM todos WHERE id=? AND user_id=?`);
  deleteTodo.run(id, req.userId);
  res.json({ message: "Todo deleted successfully" });
});

export default router;
