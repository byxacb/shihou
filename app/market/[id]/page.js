import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { bumpView, getRecipe } from "@/lib/market";
import { ownedIds } from "@/lib/owned";
import { deviceId } from "@/lib/device";
import { mine, stats } from "@/lib/social";
import VerifyPay from "@/components/VerifyPay";
import RecipeCard from "@/components/RecipeCard";
import RecipeActions from "@/components/RecipeActions";

export const dynamic = "force-dynamic";

export default async function RecipePage({ params }) {
  const { id } = await params;
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  const store = await cookies();
  const req = { cookies: { get: (k) => store.get(k) } };
  const device = deviceId(req);
  const owned = ownedIds(req).includes(id);
  const s = await stats(id);
  const liked = device ? (await mine("like", device)).includes(id) : false;
  const saved = device ? (await mine("save", device)).includes(id) : false;
  const views = await bumpView(id);

  const free = Number(recipe.price) === 0;
  const unlocked = owned || free;
  const isMine = Boolean(device) && recipe.device === device;

  return (
    <main className="recipe-page">
      <Link href="/market" className="recipe-back" aria-label="返回食谱广场">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
          <path d="M15 5 L8 12 L15 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>食谱广场</span>
      </Link>

      <article className="recipe-card">
        <div className="recipe-shot">
          <img src={recipe.photo} alt={recipe.name} />
        </div>
        <div className="recipe-body">
          <div className="recipe-kicker">{free ? "创意素菜 · 免费公开" : "创意素菜"}</div>
          <h1 className="recipe-name">{recipe.name}</h1>
          <div className="recipe-author">@{recipe.author}　·　{views} 看过</div>

          <RecipeActions id={recipe.id} liked={liked} saved={saved} likes={s.likes} saves={s.saves} mine={isMine} />

          <div className="recipe-block">
            <h2>食材</h2>
            <p>{recipe.ingredients || "见做法"}</p>
          </div>

          <RecipeCard
            recipe={{
              id: recipe.id,
              name: recipe.name,
              author: recipe.author,
              photo: recipe.photo,
              ingredients: recipe.ingredients,
              price: free ? 0 : recipe.price,
            }}
          />

          {unlocked ? (
            <div className="recipe-block">
              <h2>做法</h2>
              <p className="recipe-steps">{recipe.steps || "作者还没写做法。"}</p>
            </div>
          ) : (
            <div className="recipe-lock">
              <p>做法还没解锁。用 {recipe.price} 稻米换这一份。</p>
              <form method="post" action={`/api/pay/start?ref=${recipe.id}`}>
                <button type="submit" className="recipe-buy">用 {recipe.price} 稻米解锁做法</button>
              </form>
              <VerifyPay refId={recipe.id} />
            </div>
          )}
        </div>
      </article>
    </main>
  );
}
