import { notFound } from "next/navigation";
import Link from "next/link";
import terms from "@/data/calendar.json";

export const dynamic = "force-dynamic";

function isValidDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && s >= "2026-01-01" && s <= "2026-12-31";
}

export async function generateMetadata({ params }) {
  const { date } = await params;
  const term = terms.find((t) => date >= t.start && date <= t.end);
  return {
    title: `食候 · ${date}${term ? ` ${term.name}` : ""} 的三餐`,
    description: term?.line || "一页纸，三餐饭，二十四番风候。",
  };
}

export default async function CardPage({ params }) {
  const { date } = await params;
  if (!isValidDate(date)) notFound();

  let data = null;
  try {
    const base = process.env.NEXT_PUBLIC_SITE_ORIGIN || "http://127.0.0.1:3100";
    const res = await fetch(`${base}/api/recommend?date=${date}`, { cache: "no-store" });
    if (res.ok) data = await res.json();
  } catch {
    data = null;
  }

  if (!data?.meals?.length) {
    return (
      <main className="card-page">
        <div className="card-page-empty">
          <h1>这一天的食单没取到</h1>
          <Link href="/" className="card-page-back">回到今天三餐</Link>
        </div>
      </main>
    );
  }

  const totals = data.meals.reduce(
    (acc, m) => {
      acc.kcal += Number(m.dish?.estimate?.kcal || 0);
      acc.protein += Number(m.dish?.estimate?.protein || 0);
      acc.fiber += Number(m.dish?.estimate?.fiber || 0);
      acc.calcium += Number(m.dish?.estimate?.calcium || 0);
      return acc;
    },
    { kcal: 0, protein: 0, fiber: 0, calcium: 0 }
  );

  return (
    <main className="card-page">
      <div className="card-page-inner">
        <CardView
          date={data.date}
          term={data.term.name}
          dayIndex={data.dayIndex}
          termLine={data.term.line}
          meals={data.meals}
          totals={totals}
        />
        <Link href={`/?date=${data.date}`} className="card-page-back">在食候里看这一天</Link>
      </div>
    </main>
  );
}

async function CardView(props) {
  const { default: CardBody } = await import("@/components/CardBodyClient");
  return <CardBody {...props} shareUrl="" />;
}
