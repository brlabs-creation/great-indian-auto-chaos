import { redirect } from "next/navigation";
import { adminIsSetUp, currentAdmin } from "@/server/admin";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <div className="mx-auto mt-[12vh] max-w-sm">
      <h1 className="font-display text-4xl leading-none font-extrabold text-pink-deep">Admin</h1>
      {adminIsSetUp() ? <LoginForm /> : <p className="mt-4 text-lg">Admin is not set up on this server. The README explains how to make an admin key.</p>}
    </div>
  );
}
