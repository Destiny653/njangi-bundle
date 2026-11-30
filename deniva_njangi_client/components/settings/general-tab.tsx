'use client';

import React from 'react';
import { useFormContext } from 'react-hook-form';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { UpdateOrgFormValues } from '@/lib/schemas/index.schema';
import { FileUploader } from '@/components/shared/file-uploader';

export function GeneralSettingsTab() {
  const form = useFormContext<UpdateOrgFormValues>();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Logic for actual upload would go here. For now, we simulate with a temporary URL
      const reader = new FileReader();
      reader.onloadend = () => {
        form.setValue('logoUrl', reader.result as string, {
          shouldDirty: true,
        });
        toast.success('Logo selected successfully!');
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Organization Name</FormLabel>
            <FormControl>
              <Input placeholder="Enter name" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="logoUrl"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Organization Logo</FormLabel>
            <FormControl>
              <div className="space-y-4">
                {field.value && (
                  <div className="relative h-24 w-24 overflow-hidden rounded-xl border">
                    <img
                      src={field.value}
                      alt="Logo Preview"
                      className="h-full w-full object-cover"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6 rounded-full"
                      onClick={() =>
                        form.setValue('logoUrl', '', { shouldDirty: true })
                      }
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                <FileUploader
                  onFileChange={handleFileUpload}
                  className={field.value ? 'h-32' : 'h-48'}
                />
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-zinc-100" />
                  <span className="text-[10px] tracking-wider text-zinc-400 uppercase">
                    or provide URL
                  </span>
                  <div className="h-px flex-1 bg-zinc-100" />
                </div>
                <Input
                  placeholder="https://example.com/logo.png"
                  {...field}
                  value={field.value || ''}
                  className="h-9 text-xs"
                />
              </div>
            </FormControl>
            <FormDescription>
              Recommended size: 512x512px. PNG or JPG.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Tell us a little about your organization"
                className="resize-none"
                {...field}
                value={field.value || ''}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
