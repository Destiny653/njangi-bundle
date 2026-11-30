'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Calendar } from '@/components/ui/calendar';
import {
  GenerateSessionSchema,
  GenerateSessionFormValues,
  Fund,
} from '@/lib/schemas/index.schema';
import { useFunds } from '@/hooks/use-funds';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

interface GenerateSessionSheetProps {
  fund: Fund | null;
  isOpen: boolean;
  onClose: () => void;
}

export function GenerateSessionSheet({
  fund,
  isOpen,
  onClose,
}: GenerateSessionSheetProps) {
  const { useGenerateSessions } = useFunds();
  const generateMutation = useGenerateSessions();

  const form = useForm<GenerateSessionFormValues>({
    resolver: zodResolver(GenerateSessionSchema),
    defaultValues: {
      fundId: '',
      startDate: undefined,
    },
  });

  useEffect(() => {
    if (fund) {
      form.setValue('fundId', fund.id);
    }
  }, [fund, form]);

  const onSubmit = (values: GenerateSessionFormValues) => {
    generateMutation.mutate(values, {
      onSuccess: () => {
        onClose();
        form.reset();
      },
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="p-6 sm:max-w-[425px]">
        <SheetHeader>
          <SheetTitle>Generate Sessions</SheetTitle>
          <SheetDescription>
            Create meeting sessions for {fund?.name}. Sessions will be generated
            based on the fund&apos;s schedule ({fund?.meetingFrequency} on{' '}
            {fund?.meetingDay}).
          </SheetDescription>
        </SheetHeader>
        <div className="py-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={'ghost'}
                            className={cn(
                              'bg-primary/10 hover:bg-primary/20 hover:text-primary w-full justify-start text-left font-normal',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value ? (
                              format(field.value, 'PPP')
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date(new Date().setHours(0, 0, 0, 0))
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>
                      Select the date for the first meeting/session.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={generateMutation.isPending}
                  className="bg-primary text-primary-foreground"
                >
                  {generateMutation.isPending
                    ? 'Generating...'
                    : 'Generate Sessions'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
