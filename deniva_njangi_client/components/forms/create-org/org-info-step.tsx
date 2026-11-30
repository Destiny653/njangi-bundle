'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  OrgInfoSchema,
  OrgInfoFormValues,
} from '@/lib/schemas/organisation.schema';
import { useCreateOrgStore } from '@/hooks/use-create-org-store';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Building2, Link as LinkIcon } from 'lucide-react';

export function OrgInfoStep() {
  const { formData, setFormData } = useCreateOrgStore();
  const router = useRouter();

  const form = useForm<OrgInfoFormValues>({
    resolver: zodResolver(OrgInfoSchema),
    defaultValues: {
      name: formData.name || '',
      slug: formData.slug || '',
      description: formData.description || '',
    },
  });

  // Auto-generate slug from name
  const name = form.watch('name');
  useEffect(() => {
    if (name && !formData.slug) {
      const generatedSlug = name
        .toLowerCase()
        .replace(/ /g, '-')
        .replace(/[^\w-]+/g, '');
      form.setValue('slug', generatedSlug);
    }
  }, [name, form, formData.slug]);

  const onSubmit = (data: OrgInfoFormValues) => {
    setFormData(data);
    router.push('/org/create/admin');
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Organisation Name</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Building2 className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      placeholder="Njangi Group A"
                      className="h-10 border-zinc-200 bg-zinc-50 pl-10 text-sm"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug (URL Identifier)</FormLabel>
                <FormControl>
                  <div className="relative">
                    <LinkIcon className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      placeholder="njangi-group-a"
                      className="h-10 border-zinc-200 bg-zinc-50 pl-10 text-sm"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormDescription>
                  This will be used in your organisation&apos;s unique URL.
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
                    placeholder="Briefly describe your organisation..."
                    className="resize-none p-3 text-sm"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 flex-1 font-bold"
            onClick={() => router.back()}
          >
            Back
          </Button>
          <Button type="submit" className="h-10 flex-1 font-bold">
            Next: Settings
          </Button>
        </div>
      </form>
    </Form>
  );
}
