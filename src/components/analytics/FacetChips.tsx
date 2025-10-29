// Facet chips component for filtering
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FacetChip {
  key: string;
  label: string;
  value: string;
  count?: number;
}

interface FacetChipsProps {
  facets: FacetChip[];
  selected: string[];
  onSelectionChange: (selected: string[]) => void;
  maxVisible?: number;
  className?: string;
}

export function FacetChips({
  facets,
  selected,
  onSelectionChange,
  maxVisible = 10,
  className
}: FacetChipsProps) {
  const [showAll, setShowAll] = useState(false);

  const visibleFacets = showAll ? facets : facets.slice(0, maxVisible);
  const hasMore = facets.length > maxVisible;

  const toggleSelection = (value: string) => {
    if (selected.includes(value)) {
      onSelectionChange(selected.filter(v => v !== value));
    } else {
      onSelectionChange([...selected, value]);
    }
  };

  const clearAll = () => {
    onSelectionChange([]);
  };

  return (
    <div className={cn("space-y-3", className)}>
      {/* Selected filters */}
      {selected.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Active Filters</span>
            <Button variant="ghost" size="sm" onClick={clearAll}>
              Clear All
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selected.map(value => {
              const facet = facets.find(f => f.value === value);
              return (
                <Badge
                  key={value}
                  variant="default"
                  className="flex items-center gap-1"
                >
                  {facet?.label || value}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => toggleSelection(value)}
                  />
                </Badge>
              );
            })}
          </div>
        </div>
      )}

      {/* Available facets */}
      <div className="space-y-2">
        <span className="text-sm font-medium">Filter by</span>
        <div className="flex flex-wrap gap-2">
          {visibleFacets.map(facet => (
            <Badge
              key={facet.key}
              variant={selected.includes(facet.value) ? "default" : "outline"}
              className={cn(
                "cursor-pointer transition-colors",
                selected.includes(facet.value) 
                  ? "bg-primary text-primary-foreground" 
                  : "hover:bg-muted"
              )}
              onClick={() => toggleSelection(facet.value)}
            >
              {facet.label}
              {facet.count !== undefined && (
                <span className="ml-1 text-xs opacity-70">
                  ({facet.count})
                </span>
              )}
            </Badge>
          ))}
        </div>
        
        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            className="mt-2"
          >
            {showAll ? 'Show Less' : `Show All ${facets.length} Options`}
          </Button>
        )}
      </div>
    </div>
  );
}
