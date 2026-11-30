'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  FounderSchema,
  FounderFormValues,
} from '@/lib/schemas/organisation.schema';
import { useCreateOrgStore } from '@/hooks/use-create-org-store';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { User, Phone, Mail } from 'lucide-react';

export function FounderStep() {
  const { formData, setFormData } = useCreateOrgStore();
  const router = useRouter();

  const form = useForm<FounderFormValues>({
    resolver: zodResolver(FounderSchema),
    defaultValues: {
      founderName: formData.founderName || '',
      founderPhone: formData.founderPhone || '',
      founderEmail: formData.founderEmail || '',
    },
  });

  const onSubmit = (data: FounderFormValues) => {
    setFormData(data);
    router.push('/org/create/settings');
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="founderName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <div className="relative">
                    <User className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      placeholder="John Doe"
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
            name="founderPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Phone className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      placeholder="+237 ..."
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
            name="founderEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Mail className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      type="email"
                      placeholder="founder@example.com"
                      className="h-10 border-zinc-200 bg-zinc-50 pl-10 text-sm"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" className="h-10 w-full font-bold">
          Next: Organisation Info
        </Button>
      </form>
    </Form>
  );
}
