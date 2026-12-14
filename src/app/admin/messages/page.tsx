import { MailContentLookup } from "~/components/customer/mail-content-lookup";

export default async function AdminMessagesPage({ searchParams }: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const email = typeof params.email === "string" ? params.email : "";
  return <MailContentLookup key={email} initialEmail={email} />;
}
