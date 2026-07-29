import PricingCard from "@/components/PricingCard";
import { CREDIT_PACKAGES } from "@/lib/types";

export default function PricingPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-warm-900 mb-4">Pricing</h1>
        <p className="text-lg text-warm-600">Start with 3 free credits. Purchase more when you need them.</p>
      </div>

      <div className="mb-8 p-4 rounded-xl bg-beige-150 border border-beige-200 text-center">
        <p className="text-primary font-medium">Free Trial: 3 credits</p>
        <p className="text-sm text-warm-600">No credit card required. Sign up and start immediately.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {CREDIT_PACKAGES.map((pkg) => (
          <PricingCard key={pkg.name} name={pkg.name} credits={pkg.credits} amount={pkg.amount} />
        ))}
      </div>
    </div>
  );
}