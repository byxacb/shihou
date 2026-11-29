import Link from "next/link";
import recipes from "@/data/recipes.json";

export const metadata = {
  title: "菜谱库 · 食候",
  description: "从开源菜谱整理的素食菜谱：食材、调料、做法、热量。",
};

const SLOT = { breakfast: "早", lunch: "午", dinner: "晚" };

export default function DishesPage() {
  const list = recipes.dishes || [];
  const groups = ["breakfast", "lunch", "dinner"].map((slot) => ({
    slot,
    items: list.filter((d) => d.slot === slot),
  }));

  return (
    <main className="dish-page">
      <header className="dish-head">
        <h1>菜谱库</h1>
        <p>
          共 {list.length} 道全素菜谱，来源{" "}
          <a href={recipes.source} target="_blank" rel="noreferrer">HowToCook</a>
          。每道都带食材、调料、步骤与热量。
        </p>
        <Link href="/" className="dish-back">回到今天三餐</Link>
      </header>

      {groups.map((g) => (
        <section key={g.slot} className="dish-group">
          <h2>{SLOT[g.slot]} · {g.items.length} 道</h2>
          <div className="dish-list">
            {g.items.map((d) => (
              <details key={d.id} className="dish-item">
                <summary>
                  <span className="dish-name">{d.name}</span>
                  {d.kcal ? <span className="dish-kcal">{d.kcal} 大卡</span> : null}
                </summary>
                <div className="dish-body">
                  <div className="dish-cols">
                    <div>
                      <h3>食材</h3>
                      <p>{d.ingredients.join("、") || "—"}</p>
                    </div>
                    <div>
                      <h3>调料</h3>
                      <p>{d.seasonings.join("、") || "—"}</p>
                    </div>
                  </div>
                  <h3>做法</h3>
                  <ol>{d.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
