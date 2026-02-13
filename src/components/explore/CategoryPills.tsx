"use client";

import { Button } from "@/components/ui/button";

interface CategoryPillsProps {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
}

export function CategoryPills({
  categories,
  activeCategory,
  onCategoryChange,
}: CategoryPillsProps) {
  return (
    <div
      className="overflow-x-auto pb-2"
      data-testid="category-pills"
      style={{
        maskImage:
          "linear-gradient(to right, black calc(100% - 2rem), transparent)",
        WebkitMaskImage:
          "linear-gradient(to right, black calc(100% - 2rem), transparent)",
      }}
    >
      <div className="flex gap-2">
        <Button
          variant={activeCategory === "All" ? "default" : "outline"}
          size="sm"
          className="rounded-full shrink-0"
          onClick={() => onCategoryChange("All")}
          data-testid="category-pill-all"
        >
          All
        </Button>
        {categories.map((category) => {
          const slug = category.toLowerCase().replace(/\s+/g, "-");
          return (
            <Button
              key={category}
              variant={activeCategory === category ? "default" : "outline"}
              size="sm"
              className="rounded-full shrink-0"
              onClick={() => onCategoryChange(category)}
              data-testid={`category-pill-${slug}`}
            >
              {category}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
