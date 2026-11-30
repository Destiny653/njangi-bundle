import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Marie-Claire Nzimbi',
    role: 'President, Women United Savings',
    location: 'Douala, Cameroon',
    content:
      "AFLOFI transformed how we manage our women's cooperative. We went from chasing members for contributions to receiving automatic payments. The transparency has increased trust among our 45 members.",
    rating: 5,
  },
  {
    name: 'Jean-Pierre Kamga',
    role: 'Treasurer, Tech Professionals Club',
    location: 'Yaoundé, Cameroon',
    content:
      'As a treasurer, I used to spend weekends reconciling accounts. Now everything is automated. The reports feature makes our quarterly meetings so much easier - every member can see exactly where the money is.',
    rating: 5,
  },
  {
    name: 'Fatou Sow',
    role: 'Founder, Village Savings Group',
    location: 'Dakar, Senegal',
    content:
      "Even our less tech-savvy members find the platform easy to use. The mobile access means members can contribute from anywhere. We've grown from 15 to 80 members in just one year!",
    rating: 5,
  },
];

export function LandingTestimonials() {
  return (
    <section className="bg-zinc-50 py-24 dark:bg-zinc-900/50">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="mb-16 text-center">
          <span className="text-primary mb-4 inline-block text-sm font-semibold tracking-wider uppercase">
            Testimonials
          </span>
          <h2 className="mb-4 text-4xl font-bold text-zinc-900 dark:text-white">
            Loved by <span className="text-primary">communities</span> across
            Africa
          </h2>
          <p className="mx-auto max-w-2xl text-zinc-600 dark:text-zinc-400">
            See why thousands of organizations trust AFLOFI to manage their
            finances.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="group hover:border-primary/20 dark:hover:border-primary/30 relative flex flex-col rounded-3xl border border-zinc-200 bg-white p-8 transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Quote icon */}
              <Quote className="text-primary/20 mb-4 h-10 w-10" />

              {/* Rating */}
              <div className="mb-4 flex gap-1">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-4 w-4 fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>

              {/* Content */}
              <p className="mb-6 flex-1 leading-relaxed text-zinc-600 dark:text-zinc-400">
                &quot;{testimonial.content}&quot;
              </p>

              {/* Author */}
              <div className="flex items-center gap-4 border-t border-zinc-100 pt-6 dark:border-zinc-800">
                <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold">
                  {testimonial.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-white">
                    {testimonial.name}
                  </p>
                  <p className="text-sm text-zinc-500">{testimonial.role}</p>
                  <p className="text-primary text-xs">{testimonial.location}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
