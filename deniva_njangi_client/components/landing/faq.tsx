'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    question: 'What is a Njangi?',
    answer:
      'A Njangi (also known as a Tontine or Round-Robin Savings) is a community-based savings and credit system where members contribute a fixed amount regularly, and the total pool is given to one member at a time on a rotational basis.',
  },
  {
    question: 'How does AFLOFI automate Njangi contributions?',
    answer:
      'AFLOFI is a recording and management tool. It provides a digital dashboard to track contributions recorded by your administrators, send automated reminders, and provide transparency for every member. AFLOFI does not collect or hold any money directly.',
  },
  {
    question: 'Is my money safe with AFLOFI Njangi?',
    answer:
      'AFLOFI acts as a secure ledger for your group. Because we do not collect, hold, or process your funds directly, your money stays within your community’s existing trusted financial channels. We provide the transparency to ensure every record is accurate and visible to all members.',
  },
  {
    question: 'Can I create multiple funds for different purposes?',
    answer:
      'Absolutely! You can create different funds within your organization for school fees, investments, emergency needs, or social events, each with its own contribution rules and schedules.',
  },
  {
    question: 'How do payouts work?',
    answer:
      'Payouts are managed according to the rules set by your organization. The platform tracks who is due for the next "hand" and ensures that the funds are correctly allocated and recorded.',
  },
  {
    question: 'What happens if a member misses a contribution?',
    answer:
      'AFLOFI allows administrators to set rules for late payments or missed contributions. The system automatically flags defaults and can apply pre-defined penalties to maintain the fund’s integrity.',
  },
];

export function LandingFAQ() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="container mx-auto max-w-4xl px-6">
        <div className="mb-8 text-center">
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-[#542177] uppercase">
            Need to know
          </p>
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            AFLOFI Njangi
          </h2>
          <p className="text-sm text-zinc-600 sm:text-base">
            Commonly asked questions about our platform
          </p>
        </div>

        <Accordion
          type="single"
          collapsible
          className="mx-auto grid w-full gap-x-6 md:grid-cols-2"
        >
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="rounded-none border-x-0 border-t-0 border-b border-zinc-200 px-2 transition-colors hover:bg-zinc-50/70"
            >
              <AccordionTrigger className="py-4 text-left text-sm font-semibold text-zinc-900 hover:no-underline">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-6 text-zinc-600">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
