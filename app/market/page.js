import Link from "next/link";
import { readMarket, publicRecipe } from "@/lib/market";
import { sessionFromRequest } from "@/lib/auth";
import { ownedIds } from "@/lib/owned";
import { cookies } from "next/headers";
import MarketClient from "@/components/MarketClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "创意食谱广场 · 食候",
  description: "大家自己发明的素菜：看图、看作者，用稻米积分换做法。",
};

export default async function MarketPage() {
  const store = await cookies();
  const fakeReq = { cookies: { get: (k) => store.get(k) } };
  const recipes = await readMarket();
  const owned = ownedIds(fakeReq);
  const user = sessionFromRequest(fakeReq);
  const list = recipes.map((r) => publicRecipe(r, owned.includes(r.id)));

  return (
    <main className="market-page">
      <header className="market-head">
        <div>
          <h1>创意食谱广场</h1>
          <p>自己做出来的素菜，传上来；别人用稻米换你的做法。</p>
        </div>
        <div className="market-head-actions">
          <Link href="/" className="market-back" aria-label="返回今天三餐">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <path d="M15 5 L8 12 L15 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>回到今天三餐</span>
          </Link>
        </div>
      </header>
      <MarketClient signedIn={Boolean(user)} initial={list} />
    </main>
  );
}
