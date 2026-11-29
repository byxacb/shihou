"use client";

import CardBody, { useCardImages } from "@/components/CardBody";

export default function CardBodyClient({ date, term, dayIndex, termLine, meals, totals, shareUrl }) {
  const imgs = useCardImages(meals, true);
  return (
    <CardBody
      date={date}
      term={term}
      dayIndex={dayIndex}
      termLine={termLine}
      meals={meals}
      totals={totals}
      streak={0}
      total={0}
      handle=""
      shareUrl={shareUrl}
      imgs={imgs}
    />
  );
}
