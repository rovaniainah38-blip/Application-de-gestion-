const Project = require("../models/Project");
const Ticket = require("../models/Ticket");
const Comment = require("../models/Comment");
const User = require("../models/User");
const { getRole } = require("../middleware/projectRole");

const POPULATE = "nom prenom email";


exports.create = async (req, res) => {
  try {
    const { titre, description, statut } = req.body;
    if (!titre || !description)
      return res.status(400).json({ message: "Titre et description obligatoires" });

    const project = await Project.create({
      titre,
      description,
      statut: statut || "Actif",
      owner: req.user._id,
    });
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.list = async (req, res) => {
  const uid = req.user._id;
  const projects = await Project.find({
    $or: [{ owner: uid }, { admins: uid }, { teams: uid }],
  })
    .populate("owner", POPULATE)
    .sort({ createdAt: -1 });

  res.json(projects.map((p) => ({ ...p.toObject(), myRole: getRole(p, uid) })));
};


exports.getOne = async (req, res) => {
  const project = await Project.findById(req.project._id)
    .populate("owner", POPULATE)
    .populate("admins", POPULATE)
    .populate("teams", POPULATE);
  res.json({ ...project.toObject(), myRole: req.role });
};

exports.update = async (req, res) => {
  try {
    const { titre, description, statut } = req.body;
    if (titre) req.project.titre = titre;
    if (description) req.project.description = description;
    if (statut) req.project.statut = statut;
    await req.project.save();
    res.json(req.project);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};


exports.remove = async (req, res) => {
  const tickets = await Ticket.find({ project: req.project._id }).select("_id");
  await Comment.deleteMany({ ticket: { $in: tickets.map((t) => t._id) } });
  await Ticket.deleteMany({ project: req.project._id });
  await req.project.deleteOne();
  res.json({ message: "Projet supprimé" });
};

const findUserByEmail = async (email) => {
  if (!email) return null;
  return User.findOne({ email: email.toLowerCase().trim() });
};


exports.addAdmin = async (req, res) => {
  const user = await findUserByEmail(req.body.email);
  if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

  if (String(user._id) === String(req.project.owner))
    return res.status(409).json({ message: "Le propriétaire est déjà administrateur" });

  req.project.teams.pull(user._id); // s'il était simple membre, il devient admin
  req.project.admins.addToSet(user._id);
  await req.project.save();
  res.json({ message: "Administrateur ajouté" });
};

exports.addTeam = async (req, res) => {
  const user = await findUserByEmail(req.body.email);
  if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

  if (getRole(req.project, user._id) && getRole(req.project, user._id) !== "team")
    return res.status(409).json({ message: "Cet utilisateur est déjà propriétaire ou administrateur" });

  req.project.teams.addToSet(user._id);
  await req.project.save();
  res.json({ message: "Membre d'équipe ajouté" });
};


exports.removeAdmin = async (req, res) => {
  req.project.admins.pull(req.params.userId);
  await req.project.save();
  res.json({ message: "Administrateur retiré" });
};


exports.removeTeam = async (req, res) => {
  req.project.teams.pull(req.params.userId);
  await req.project.save();
  res.json({ message: "Membre retiré" });
};