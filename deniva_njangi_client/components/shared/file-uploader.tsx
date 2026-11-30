'use client';

import React from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploaderProps {
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}

export function FileUploader({ onFileChange, className }: FileUploaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      className={cn(
        'group bg-muted/30 hover:border-primary/50 hover:bg-muted/50 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed p-4 transition-all',
        className,
      )}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileChange}
        className="hidden"
        multiple
      />
      <div className="bg-background flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-transform group-hover:scale-110">
        <UploadCloud className="text-muted-foreground group-hover:text-primary h-4 w-4" />
      </div>
      <div className="flex flex-col items-center text-center">
        <span className="text-xs font-medium">Click to upload</span>
        <span className="text-muted-foreground text-[10px]">
          PDF, PNG, JPG (max 5MB)
        </span>
      </div>
    </div>
  );
}
