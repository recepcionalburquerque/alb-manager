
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

  const { text, fill } = config[priority] || config['Normal'];
  const textLength = text.length;

  // Adjust font size based on number of characters to prevent overflow
  const fontSize = 15 - (textLength > 1 ? (textLength-1) * 2.5 : 0);

  return (
    <div className={cn('relative h-6 w-6', className)}>
      <svg
        viewBox="0 0 24 24"
        className={cn('w-full h-full', fill)}
        xmlns="http://www.w3.org/2000/svg"
        fillRule="evenodd"
        clipRule="evenodd"
      >
        <path d="M12 2.16-0.34 21.99h24.68L12 2.16z" transform="matrix(.98333 0 0 .91667 .199 1.002)"/>
        <path d="m12 2-1 2-9 16c-1.12 2 0 3 2 3h16c2 0 3.12-1 2-3l-9-16-1-2z" strokeLinejoin="round" strokeMiterlimit="1.5" strokeWidth="1.2" />

      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-white font-bold"
        style={{ fontSize: `${fontSize}px`, lineHeight: 1, top: '2px' }}
      >
        {text}
      </span>
    </div>
  );
}
