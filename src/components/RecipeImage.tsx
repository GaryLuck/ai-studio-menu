import {useState} from 'react';
import {UtensilsCrossed} from 'lucide-react';

interface RecipeImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function RecipeImage({src, alt, className = ''}: RecipeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F0F4F1] to-[#E5EBE7] text-[#4C6458] ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="w-6 h-6 opacity-60" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
