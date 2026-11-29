import Today from "@/components/Today";

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(sp?.date || "") ? sp.date : "";
  return <Today initialDate={initialDate} />;
}
