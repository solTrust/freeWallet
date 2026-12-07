import { Link } from "react-router-dom";

export function App() {
  return (
    <main className="landing">
      <h1>freeWallet</h1>
      <p className="tagline">Envoie de la crypto à un simple numéro de téléphone.</p>
      <nav>
        <Link className="btn primary" to="/send">Envoyer de l'argent</Link>{" "}
        <Link className="btn primary" to="/create">Créer mon wallet</Link>
      </nav>
    </main>
  );
}
