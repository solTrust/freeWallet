import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export function StatusPage() {
  const { id = "" } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["status", id],
    queryFn: () => api.orderStatus(id),
    refetchInterval: 5000,
  });

  return (
    <main>
      <h1>Suivi</h1>
      <p className="tagline">Statut de la commande {id.slice(0, 10)}…</p>

      <div className="card">
        {isLoading && <p>Chargement…</p>}
        {error && <p className="error">{String(error)}</p>}
        {data && (
          <>
            <p>
              Statut actuel :{" "}
              <span className={`status ${data.status}`}>{data.status}</span>
            </p>
            <p className="steps">
              Montant (unités min.) : {data.amount}
              <br />
              Échéance : {new Date(data.deadline).toLocaleString()}
            </p>
            {data.escrowAddress && (
              <p className="mono">{data.escrowAddress}</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
