import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Connexion from "./pages/Login";
import Inscription from "./pages/Register";
import MotDePasseOublie from "./pages/ForgotPassword";
import NouveauMotDePasse from "./pages/ResetPassword";
import Projets from "./pages/Projects";
import PageProjet from "./pages/ProjectPage";

function RoutePrivee({ children }) {
  const { utilisateur, chargement } = useAuth();
  if (chargement) return <p className="centre">Chargement...</p>;
  return utilisateur ? children : <Navigate to="/login" replace />;
}

function RoutePublique({ children }) {
  const { utilisateur, chargement } = useAuth();
  if (chargement) return <p className="centre">Chargement...</p>;
  return utilisateur ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <RoutePrivee>
            <Projets />
          </RoutePrivee>
        }
      />
      <Route
        path="/projets/:id"
        element={
          <RoutePrivee>
            <PageProjet />
          </RoutePrivee>
        }
      />
      <Route
        path="/login"
        element={
          <RoutePublique>
            <Connexion />
          </RoutePublique>
        }
      />
      <Route
        path="/register"
        element={
          <RoutePublique>
            <Inscription />
          </RoutePublique>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <RoutePublique>
            <MotDePasseOublie />
          </RoutePublique>
        }
      />
      <Route
        path="/reset-password/:token"
        element={
          <RoutePublique>
            <NouveauMotDePasse />
          </RoutePublique>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}