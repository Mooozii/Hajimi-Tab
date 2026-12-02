import { useEffect, useState } from 'react';

interface ClockWidgetProps {
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
}

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function formatClock(now: Date, use24Hour: boolean, showSeconds: boolean) {
  let hours = now.getHours();
  const period = !use24Hour ? (hours >= 12 ? 'PM' : 'AM') : '';
  if (!use24Hour) {
    hours = hours % 12 || 12;
  }
  const hh = String(hours).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const timeText = showSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
  const dateText = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${WEEKDAYS[now.getDay()]}`;

  return { timeText, period, dateText };
}

export function ClockWidget({ use24Hour, showSeconds, showDate }: ClockWidgetProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { timeText, period, dateText } = formatClock(now, use24Hour, showSeconds);

  return (
    <div className="flex flex-col items-center select-none text-center mb-6">
      <div className="flex items-baseline gap-2.5 clock-shadow">
        <time
          dateTime={now.toISOString()}
          className="text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums leading-none"
        >
          {timeText}
        </time>
        {period && (
          <span className="text-sm sm:text-base font-medium tracking-wider opacity-75">
            {period}
          </span>
        )}
      </div>
      {showDate && (
        <p className="mt-2 text-xs sm:text-sm font-medium opacity-75 tracking-wide clock-shadow">
          {dateText}
        </p>
      )}
    </div>
  );
}
