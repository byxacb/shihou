import CalendarPage from "@/components/Calendar";

export const metadata = {
  title: "节气日历 · 食候",
  description: "按 2026 年二十四节气查看每天，点日期看食单。",
};

export default async function CalendarRoute({ searchParams }) {
  const sp = await searchParams;
  const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(sp?.date || "") ? sp.date : "";
  return <CalendarPage initialDate={initialDate} />;
}
