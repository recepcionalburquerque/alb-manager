
import type { Priority } from '@/app/dashboard/ots/page';
import { cn } from '@/lib/utils';

interface PriorityIconProps {
  priority?: Priority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  if (!priority) return null;

  const config = {
    Normal: { text: '!', color: 'text-gray-500', fill: 'fill-gray-500' },
    Alto: { text: '!!', color: 'text-yellow-500', fill: 'fill-yellow-500' },
    Urgente: { text: '!!!', color: 'text-red-500', fill: 'fill-red-500' },
  };

  const { text, color, fill } = config[priority] || config['Normal'];
  const textLength = text.length;

  // Adjust font size based on number of characters to prevent overflow
  const fontSize = 14 - (textLength > 1 ? (textLength-1) * 2 : 0);

  return (
    <div className={cn('relative h-5 w-5', className)}>
      <svg
        viewBox="0 0 24 24"
        className={cn('w-full h-full', fill)}
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M12 2L1 21H23L12 2Z" />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-white font-bold"
        style={{ fontSize: `${fontSize}px`, lineHeight: 1 }}
      >
        {text}
      </span>
    </div>
  );
}
