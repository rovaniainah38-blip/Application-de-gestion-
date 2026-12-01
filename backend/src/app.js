require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/", (req, res) => res.json({ message: "API Trello-like OK" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/projects", require("./routes/projects"));
app.use("/api/tickets", require("./routes/tickets"));
app.use("/api/comments", require("./routes/comments"));

connectDB().then(() => {
  app.listen(process.env.PORT, () =>
    console.log(`Serveur sur http://localhost:${process.env.PORT}`)
  );
});