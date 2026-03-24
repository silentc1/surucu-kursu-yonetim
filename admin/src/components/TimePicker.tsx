import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimePickerProps {
  value: string; // "HH:mm" format
  onChange: (value: string) => void;
  placeholder?: string;
}

const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));

const allMinutes = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, "0"));

const TimePicker = ({ value, onChange, placeholder = "Saat seç" }: TimePickerProps) => {
  const [open, setOpen] = useState(false);
  const [selectedHour, setSelectedHour] = useState(() => value?.slice(0, 2) || "");
  const [selectedMinute, setSelectedMinute] = useState(() => value?.slice(3, 5) || "");
  const hourListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      setSelectedHour(value.slice(0, 2));
      setSelectedMinute(value.slice(3, 5));
    }
  }, [value]);

  useEffect(() => {
    if (open && hourListRef.current && selectedHour) {
      const el = hourListRef.current.querySelector(`[data-hour="${selectedHour}"]`) as HTMLElement;
      if (el) {
        hourListRef.current.scrollTop = el.offsetTop - 60;
      }
    }
  }, [open, selectedHour]);

  const handleSelect = (hour: string, minute: string) => {
    setSelectedHour(hour);
    setSelectedMinute(minute);
    onChange(`${hour}:${minute}`);
    setOpen(false);
  };

  const handleHourClick = (hour: string) => {
    setSelectedHour(hour);
    const min = selectedMinute || "00";
    setSelectedMinute(min);
    onChange(`${hour}:${min}`);
  };

  const handleMinuteClick = (minute: string) => {
    setSelectedMinute(minute);
    const hr = selectedHour || "09";
    setSelectedHour(hr);
    onChange(`${hr}:${minute}`);
    setOpen(false);
  };

  const displayValue = value ? value : "";

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <div className="relative">
          <Input
            type="text"
            value={displayValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="pr-9"
            maxLength={5}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-full w-9 hover:bg-transparent"
            onClick={(e) => {
              e.preventDefault();
              setOpen(!open);
            }}
          >
            <Clock className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="w-[220px] p-0"
        align="start"
        side="bottom"
        sideOffset={4}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <div className="flex">
          {/* Saat sütunu */}
          <div className="flex-1 border-r">
            <p className="text-xs font-medium text-center py-2 text-muted-foreground border-b">
              Saat
            </p>
            <div
              ref={hourListRef}
              className="h-[200px] overflow-y-auto p-1"
              onWheel={(e) => e.stopPropagation()}
            >
              {hours.map((h) => (
                <button
                  key={h}
                  data-hour={h}
                  type="button"
                  onClick={() => handleHourClick(h)}
                  className={cn(
                    "w-full text-center py-1.5 text-sm rounded hover:bg-muted transition-colors",
                    selectedHour === h && "bg-primary text-primary-foreground hover:bg-primary"
                  )}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {/* Dakika sütunu */}
          <div className="flex-1">
            <p className="text-xs font-medium text-center py-2 text-muted-foreground border-b">
              Dakika
            </p>
            <div
              className="h-[200px] overflow-y-auto p-1"
              onWheel={(e) => e.stopPropagation()}
            >
              {allMinutes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMinuteClick(m)}
                  className={cn(
                    "w-full text-center py-1.5 text-sm rounded hover:bg-muted transition-colors",
                    selectedMinute === m && "bg-primary text-primary-foreground hover:bg-primary"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Hızlı seçim */}
        <div className="border-t p-2 grid grid-cols-4 gap-1">
          {["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"].map((time) => (
            <button
              key={time}
              type="button"
              onClick={() => handleSelect(time.slice(0, 2), time.slice(3, 5))}
              className={cn(
                "text-xs py-1 rounded hover:bg-muted transition-colors",
                value === time && "bg-primary text-primary-foreground hover:bg-primary"
              )}
            >
              {time}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default TimePicker;
