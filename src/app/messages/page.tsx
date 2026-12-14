import { redirect } from "next/navigation";

export default async function MessagesPage() {
  redirect("/admin/messages");
}
