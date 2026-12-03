import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import AuthLayout from "../components/AuthLayout";
import Champ from "../components/Champ";

export default function MotDePasseOublie() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const envoyer = async (e) => {
    e.preventDefault();
    setErreur("");
    setMessage("");
    setEnvoi(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setErreur(err.response?.data?.message || "Une erreur est survenue");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="auth-titre">Mot de passe oublié</h1>
      <p className="auth-sous">
        Retour à la <Link to="/login">connexion</Link>
      </p>

      <form onSubmit={envoyer}>
        {erreur && <p className="erreur">{erreur}</p>}
        {message && <p className="succes">{message}</p>}
        <Champ
          label="Email"
          name="email"
          type="email"
          valeur={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <div className="actions">
          <button type="submit" className="bouton-principal" disabled={envoi}>
            {envoi ? "Envoi..." : "Envoyer le lien"}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}