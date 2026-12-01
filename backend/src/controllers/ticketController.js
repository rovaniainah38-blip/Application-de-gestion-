const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
const Project = require("../models/Project");
const Comment = require("../models/Comment");
const { getRole } = require("../middleware/projectRole");

const POPULATE = "nom prenom email";
const STATUTS = ["À faire", "En cours", "En validation", "Terminé"];


const getMemberProject = async (projectId, user) => {
  if (!mongoose.isValidObjectId(projectId))
    return { code: 400, message: "ID de projet invalide" };
  const project = await Project.findById(projectId);
  if (!project) return { code: 404, message: "Projet introuvable" };
  const role = getRole(project, user._id);
  if (!role) return { code: 403, message: "Vous n'êtes pas membre de ce projet" };
  return { project, role };
};


const checkAssignees = (project, assignees) => {
  if (!Array.isArray(assignees)) return "assignees doit être un tableau d'IDs";
  for (const id of assignees) {
    if (!mongoose.isValidObjectId(id) || !getRole(project, id))
      return `L'utilisateur ${id} n'est pas membre du projet`;
  }
  return null;
};

exports.loadTicket = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: "ID de ticket invalide" });

  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: "Ticket introuvable" });

  const r = await getMemberProject(ticket.project, req.user);
  if (r.code) return res.status(r.code).json({ message: r.message });

  req.ticket = ticket;
  req.project = r.project;
  req.role = r.role;
  next();
};
exports.create = async (req, res) => {
  try {
    const { titre, description, statut, dateEstimation, project, assignees = [] } = req.body;
    if (!titre || !description || !dateEstimation || !project)
      return res.status(400).json({
        message: "titre, description, dateEstimation et project sont obligatoires",
      });
    if (isNaN(new Date(dateEstimation)))
      return res.status(400).json({ message: "dateEstimation invalide (ex: 2026-12-31)" });
    if (statut && !STATUTS.includes(statut))
      return res.status(400).json({ message: `statut doit être : ${STATUTS.join(", ")}` });

    const r = await getMemberProject(project, req.user);
    if (r.code) return res.status(r.code).json({ message: r.message });

    const err = checkAssignees(r.project, assignees);
    if (err) return res.status(400).json({ message: err });

    const ticket = await Ticket.create({
      titre,
      description,
      statut: statut || "À faire",
      dateEstimation,
      project,
      creator: req.user._id,
      assignees,
    });
    res.status(201).json(ticket);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


exports.list = async (req, res) => {
  const { project, statut } = req.query;
  if (!project) return res.status(400).json({ message: "Paramètre ?project=ID requis" });

  const r = await getMemberProject(project, req.user);
  if (r.code) return res.status(r.code).json({ message: r.message });

  const filter = { project };
  if (statut) filter.statut = statut;

  const tickets = await Ticket.find(filter)
    .populate("creator", POPULATE)
    .populate("assignees", POPULATE)
    .sort({ createdAt: -1 });
  res.json(tickets);
};


exports.getOne = async (req, res) => {
  const ticket = await Ticket.findById(req.ticket._id)
    .populate("creator", POPULATE)
    .populate("assignees", POPULATE);
  const comments = await Comment.find({ ticket: ticket._id })
    .populate("author", POPULATE)
    .sort({ createdAt: 1 });
  res.json({ ...ticket.toObject(), comments });
};

exports.update = async (req, res) => {
  try {
    const { titre, description, statut, dateEstimation, assignees } = req.body;

    if (statut && !STATUTS.includes(statut))
      return res.status(400).json({ message: `statut doit être : ${STATUTS.join(", ")}` });
    if (dateEstimation && isNaN(new Date(dateEstimation)))
      return res.status(400).json({ message: "dateEstimation invalide" });
    if (assignees !== undefined) {
      const err = checkAssignees(req.project, assignees);
      if (err) return res.status(400).json({ message: err });
      req.ticket.assignees = assignees;
    }

    if (titre) req.ticket.titre = titre;
    if (description) req.ticket.description = description;
    if (statut) req.ticket.statut = statut;
    if (dateEstimation) req.ticket.dateEstimation = dateEstimation;

    await req.ticket.save();
    res.json(req.ticket);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


exports.remove = async (req, res) => {
  if (String(req.ticket.creator) !== String(req.user._id))
    return res.status(403).json({ message: "Seul le créateur du ticket peut le supprimer" });

  await Comment.deleteMany({ ticket: req.ticket._id });
  await req.ticket.deleteOne();
  res.json({ message: "Ticket supprimé" });
};