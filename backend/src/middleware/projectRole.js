const mongoose = require("mongoose");
const Project = require("../models/Project");

const getRole = (project, userId) => {
  const id = String(userId);
  if (String(project.owner) === id) return "owner";
  if (project.admins.some((a) => String(a) === id)) return "admin";
  if (project.teams.some((t) => String(t) === id)) return "team";
  return null;
};


exports.loadProject = async (req, res, next) => {
  const id = req.params.projectId || req.params.id;
  if (!mongoose.isValidObjectId(id))
    return res.status(400).json({ message: "ID de projet invalide" });

  const project = await Project.findById(id);
  if (!project) return res.status(404).json({ message: "Projet introuvable" });

  const role = getRole(project, req.user._id);
  if (!role) return res.status(403).json({ message: "Vous n'êtes pas membre de ce projet" });

  req.project = project;
  req.role = role;
  next();
};


exports.requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.role))
    return res.status(403).json({ message: "Action non autorisée pour votre rôle" });
  next();
};

exports.getRole = getRole;