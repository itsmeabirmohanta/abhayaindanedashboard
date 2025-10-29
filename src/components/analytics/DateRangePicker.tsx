// Date range picker component for analytics filtering
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface DateRangePickerProps {
  value: {
    start: Date | undefined;
    end: Date | undefined;
  };
  onChange: (range: { start: Date | undefined; end: Date | undefined }) => void;
  className?: string;
  placeholder?: string;
}

export function DateRangePicker({
  value,
  onChange,
  className,
  placeholder = "Select date range"
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    if (!value.start || (value.start && value.end)) {
      // Start new range
      onChange({ start: date, end: undefined });
    } else {
      // Complete the range
      if (date < value.start) {
        onChange({ start: date, end: value.start });
      } else {
        onChange({ start: value.start, end: date });
      }
      setIsOpen(false);
    }
  };

  const clearRange = () => {
    onChange({ start: undefined, end: undefined });
  };

  const formatRange = () => {
    if (!value.start) return placeholder;
    if (!value.end) return format(value.start, "MMM dd, yyyy");
    return `${format(value.start, "MMM dd")} - ${format(value.end, "MMM dd, yyyy")}`;
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Label>Date Range</Label>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !value.start && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {formatRange()}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3 space-y-3">
            <Calendar
              mode="single"
              selected={value.start}
              onSelect={handleDateSelect}
              disabled={(date) => date > new Date()}
              initialFocus
            />
            {value.start && !value.end && (
              <div className="text-sm text-muted-foreground text-center">
                Select end date
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={clearRange} className="flex-1">
                Clear
              </Button>
              <Button size="sm" onClick={() => setIsOpen(false)} className="flex-1">
                Done
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
