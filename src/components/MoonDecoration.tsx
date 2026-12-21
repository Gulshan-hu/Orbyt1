import { useRouterState } from "@tanstack/react-router";
import moonImage from "@/assets/moon.png";

export function MoonDecoration() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = path.startsWith("/admin");

  return (
    <div
      style={{
        position: "fixed",
        bottom: "-150px",
        right: "-150px",
        width: "600px",
        height: "600px",
        zIndex: 1,
        pointerEvents: "none",
        ...(isAdmin
          ? {
              maskImage: "radial-gradient(circle at bottom right, black 40%, transparent 75%)",
              WebkitMaskImage:
                "radial-gradient(circle at bottom right, black 40%, transparent 75%)",
            }
          : {}),
      }}
    >
      <img
        src={moonImage}
        alt=""
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          opacity: isAdmin ? 0.4 : 0.8,
        }}
      />
    </div>
  );
}
