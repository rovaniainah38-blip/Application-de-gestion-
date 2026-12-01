const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const User = require("../models/User");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  id: u._id,
  nom: u.nom,
  prenom: u.prenom,
  telephone: u.telephone,
  email: u.email,
});

exports.register = async (req, res) => {
  try {
    const { nom, prenom, telephone, email, password } = req.body;
    if (!nom || !prenom || !telephone || !email || !password)
      return res.status(400).json({ message: "Tous les champs sont obligatoires" });

    if (await User.findOne({ email }))
      return res.status(409).json({ message: "Email déjà utilisé" });

    const user = await User.create({ nom, prenom, telephone, email, password });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email et mot de passe requis" });

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password)))
    return res.status(401).json({ message: "Identifiants incorrects" });

  res.json({ token: signToken(user._id), user: publicUser(user) });
};

// JWT est stateless : la déconnexion = le client supprime le token
exports.logout = (req, res) => {
  res.json({ message: "Déconnexion réussie" });
};

exports.me = (req, res) => res.json(publicUser(req.user));

exports.updateProfile = async (req, res) => {
  try {
    const { nom, prenom, telephone, email, password } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (email && email !== user.email && (await User.findOne({ email })))
      return res.status(409).json({ message: "Email déjà utilisé" });

    if (nom) user.nom = nom;
    if (prenom) user.prenom = prenom;
    if (telephone) user.telephone = telephone;
    if (email) user.email = email;
    if (password) user.password = password;

    await user.save();
    res.json(publicUser(user));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  const reply = { message: "Si cet email existe, un lien de réinitialisation a été envoyé" };
  if (!user) return res.json(reply);

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  user.resetTokenExpire = Date.now() + 60 * 60 * 1000; // 1h
  await user.save();

  const link = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

  if (process.env.SMTP_HOST) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: user.email,
      subject: "Réinitialisation du mot de passe",
      text: `Cliquez sur ce lien (valable 1h) : ${link}`,
    });
  } else {
    // Mode développement : le lien s'affiche dans la console du serveur
    console.log("Lien de réinitialisation :", link);
  }

  res.json(reply);
};

exports.resetPassword = async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6)
    return res.status(400).json({ message: "Mot de passe trop court (min 6)" });

  const hashed = crypto.createHash("sha256").update(req.params.token).digest("hex");
  const user = await User.findOne({
    resetToken: hashed,
    resetTokenExpire: { $gt: Date.now() },
  }).select("+resetToken +resetTokenExpire");

  if (!user) return res.status(400).json({ message: "Lien invalide ou expiré" });

  user.password = password;
  user.resetToken = undefined;
  user.resetTokenExpire = undefined;
  await user.save();

  res.json({ message: "Mot de passe modifié" });
};