"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import s from "./editor.module.css";

const ENLACES = [
  { href: "/admin", nombre: "Editor" },
  { href: "/admin/invitados", nombre: "Invitados" },
  { href: "/admin/respuestas", nombre: "Respuestas" },
  { href: "/admin/publicar", nombre: "Publicar" },
];

export function Navegacion({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  return (
    <nav className={s.nav} aria-label="Secciones privadas">
      {ENLACES.map((e) => (
        <Link key={e.href} href={e.href} aria-current={ruta === e.href ? "page" : undefined}>
          {e.nombre}
        </Link>
      ))}
      <a href="/admin/vista-previa" target="_blank" rel="noopener">
        Vista previa ↗
      </a>
      {children}
    </nav>
  );
}
