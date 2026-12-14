"use client";

// Filet de sécurité ultime : intercepte les erreurs du layout racine lui-même.
// Doit rendre ses propres balises <html> / <body> (convention Next.js).
import { useEffect } from "react";

export default function LifeOSGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[LifeOS] Erreur critique (layout racine) :", error);
  }, [error]);

  return (
    <html lang="fr">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          margin: 0,
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          color: "#111111",
        }}
      >
        <div style={{ textAlign: "center", padding: "2rem", maxWidth: "32rem" }}>
          <h1 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            Erreur critique
          </h1>
          <p style={{ color: "#555555", fontSize: "0.9rem" }}>
            L&apos;application n&apos;a pas pu démarrer. Vos données locales
            restent intactes.
          </p>
          {error.digest ? (
            <p style={{ color: "#999999", fontSize: "0.75rem" }}>
              Référence : {error.digest}
            </p>
          ) : null}
          <button
            onClick={reset}
            style={{
              marginTop: "1rem",
              padding: "0.5rem 1rem",
              borderRadius: "0.5rem",
              border: "1px solid #cccccc",
              background: "#f5f5f5",
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </div>
      </body>
    </html>
  );
}
