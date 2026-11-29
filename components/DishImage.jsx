"use client";

import { useEffect, useState } from "react";

export default function DishImage({ dish, alt = "", eager = true }) {
  const [src, setSrc] = useState(dish.image || "");
  const [loading, setLoading] = useState(!dish.image);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(dish.image || "");
    setFailed(false);
    if (dish.image) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const ingredients = (dish.parts || []).map((p) => p.name).join("、");
    fetch(`/api/dish-image?id=${encodeURIComponent(dish.id)}&name=${encodeURIComponent(dish.name)}&ingredients=${encodeURIComponent(ingredients)}`)
      .then((r) => {
        if (!r.ok) throw new Error("image");
        return r.json();
      })
      .then((j) => {
        if (alive && j.url) setSrc(j.url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [dish.id, dish.name, dish.image, dish.parts]);

  if (!src) {
    return (
      <div className="dish-img-loading" aria-label={loading ? "正在生成菜品图" : "菜品图缺失"}>
        <span>{loading ? "生成菜品图" : failed ? "图片未生成" : "—"}</span>
      </div>
    );
  }

  return <img src={src} alt={alt} width={1200} height={900} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setSrc("/images/ingredients.jpg")} />;
}
