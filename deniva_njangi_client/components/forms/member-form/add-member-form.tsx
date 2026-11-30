'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateMemberSchema,
  CreateMemberFormValues,
} from '@/lib/schemas/member.schema';
import { useMembers } from '@/hooks/use-members';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AddMemberFormProps {
  onSuccess?: () => void;
}

export function AddMemberForm({ onSuccess }: AddMemberFormProps) {
  const { useCreateMember } = useMembers();
  const { mutate: createMember, isPending } = useCreateMember();

  const form = useForm<CreateMemberFormValues>({
    resolver: zodResolver(CreateMemberSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'member',
      alias: '',
    },
  });

  const onSubmit = (values: CreateMemberFormValues) => {
    createMember(values, {
      onSuccess: () => {
        form.reset();
        onSuccess?.();
      },
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base transition-all focus:ring-2"
                  placeholder="John Doe"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email Address</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base transition-all focus:ring-2"
                  placeholder="member@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base transition-all focus:ring-2"
                  placeholder="+1234567890"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="alias"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Alias (Optional)</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base transition-all focus:ring-2"
                  placeholder="Screen Name"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="min-h-10 pr-4 pl-4 text-base transition-all">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="mt-12">
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="moderator">Moderator</SelectItem>
                  <SelectItem value="admin">Administrator</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isPending} className="h-10 w-full">
            {isPending ? 'Adding...' : 'Add Member'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
