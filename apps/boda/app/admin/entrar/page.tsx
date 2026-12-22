import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminActual, hayAdmins } from "@/servidor/sesion";
import { FormAcceso } from "./form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar · Borja & Anne" };

export default async function Page() {
  if (await adminActual()) redirect("/admin");
  const alta = !(await hayAdmins());
  return <FormAcceso alta={alta} pideCodigo={alta && process.env.NODE_ENV === "production"} />;
}
