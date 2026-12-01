const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    titre: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    statut: {
      type: String,
      enum: ["À faire", "En cours", "En validation", "Terminé"],
      default: "À faire",
      required: true,
    },
    dateEstimation: { type: Date, required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ticket", ticketSchema);