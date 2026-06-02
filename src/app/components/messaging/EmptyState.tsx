import React from 'react';
import { MessageSquare } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-[rgba(251,191,36,0.1)] border border-[rgba(251,191,36,0.2)] flex items-center justify-center mb-4">
        {icon || <MessageSquare className="w-8 h-8 text-[#fbbf24]" />}
      </div>
      <h3 className="text-lg font-medium text-[#e5e5e5] mb-2">{title}</h3>
      {description && <p className="text-sm text-[#737373] max-w-sm">{description}</p>}
    </div>
  );
}
