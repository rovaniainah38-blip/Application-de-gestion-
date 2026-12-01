const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Ticket = require("../models/Ticket");
const Project = require("../models/Project");
const { getRole } = require("../middleware/projectRole");

const POPULATE = "nom prenom email";


const checkTicketAccess = async (ticketId, user) => {
  if (!mongoose.isValidObjectId(ticketId))
    return { code: 400, message: "ID de ticket invalide" };

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) return { code: 404, message: "Ticket introuvable" };

  const project = await Project.findById(ticket.project);
  if (!project || !getRole(project, user._id))
    return { code: 403, message: "Vous n'êtes pas membre de ce projet" };

  return { ticket };
};

exports.create = async (req, res) => {
  try {
    const { ticket, contenu } = req.body;
    if (!ticket || !contenu || !contenu.trim())
      return res.status(400).json({ message: "ticket et contenu sont obligatoires" });

    const r = await checkTicketAccess(ticket, req.user);
    if (r.code) return res.status(r.code).json({ message: r.message });

    const comment = await Comment.create({
      contenu,
      ticket,
      author: req.user._id,
    });
    await comment.populate("author", POPULATE);
    res.status(201).json(comment);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


exports.list = async (req, res) => {
  const { ticket } = req.query;
  if (!ticket) return res.status(400).json({ message: "Paramètre ?ticket=ID requis" });

  const r = await checkTicketAccess(ticket, req.user);
  if (r.code) return res.status(r.code).json({ message: r.message });

  const comments = await Comment.find({ ticket })
    .populate("author", POPULATE)
    .sort({ createdAt: 1 });
  res.json(comments);
};


const loadComment = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "ID de commentaire invalide" });
    return null;
  }
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    res.status(404).json({ message: "Commentaire introuvable" });
    return null;
  }
  return comment;
};


exports.update = async (req, res) => {
  const comment = await loadComment(req, res);
  if (!comment) return;

  if (String(comment.author) !== String(req.user._id))
    return res.status(403).json({ message: "Seul l'auteur peut modifier son commentaire" });

  const { contenu } = req.body;
  if (!contenu || !contenu.trim())
    return res.status(400).json({ message: "contenu obligatoire" });

  comment.contenu = contenu;
  await comment.save();
  await comment.populate("author", POPULATE);
  res.json(comment);
};


exports.remove = async (req, res) => {
  const comment = await loadComment(req, res);
  if (!comment) return;

  if (String(comment.author) !== String(req.user._id))
    return res.status(403).json({ message: "Seul l'auteur peut supprimer son commentaire" });

  await comment.deleteOne();
  res.json({ message: "Commentaire supprimé" });
};