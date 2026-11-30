'use client';

import React from 'react';
import { FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FilePreviewProps {
  file: File;
  onRemove?: () => void;
}

export function FilePreview({ file, onRemove }: FilePreviewProps) {
  const isImage = file.type.startsWith('image/');
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isImage) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file, isImage]);

  return (
    <div className="group bg-muted/20 relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-md border">
      {isImage && previewUrl ? (
        <img
          src={previewUrl}
          alt="preview"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="text-muted-foreground flex flex-col items-center justify-center">
          <FileText className="h-6 w-6" />
          <span className="max-w-[90%] truncate px-1 text-[10px]">
            {file.name.split('.').pop()}
          </span>
        </div>
      )}
      {onRemove && (
        <Button
          type="button"
          variant="destructive"
          size="icon"
          onClick={onRemove}
          className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full p-0 opacity-0 transition-opacity group-hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}
