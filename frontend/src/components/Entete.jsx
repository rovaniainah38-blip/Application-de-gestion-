import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Entete() {
  const { utilisateur, deconnexion } = useAuth();

  return (
    <header className="entete">
      <Link to="/" className="entete-logo">
        <span className="pastille">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="5" height="16" rx="1.5" fill="#fff" />
            <rect x="9.5" y="4" width="5" height="10" rx="1.5" fill="#fff" opacity="0.85" />
            <rect x="16" y="4" width="5" height="13" rx="1.5" fill="#fff" opacity="0.65" />
          </svg>
        </span>
        TaskFlow
      </Link>
      <div className="entete-droite">
        <span className="entete-nom">
          {utilisateur.prenom} {utilisateur.nom}
        </span>
        <button className="btn btn-secondaire" onClick={deconnexion}>
          Déconnexion
        </button>
      </div>
    </header>
  );
}