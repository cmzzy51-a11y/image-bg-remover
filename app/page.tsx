import BgRemover from "@/components/BgRemover";

const features = [
  { title: "100% Browser-Based", desc: "All AI processing happens securely on our servers. No downloads needed." },
  { title: "Privacy Safe", desc: "Your images are processed in real-time and never stored permanently." },
  { title: "No Sign-up Required", desc: "Start with 3 free credits instantly. No credit card needed." },
];

const steps = [
  { num: "1", title: "Upload Your Image", desc: "Drag and drop or click to upload a JPG, PNG, or WebP image." },
  { num: "2", title: "AI Removes Background", desc: "Our AI removes the background automatically in seconds." },
  { num: "3", title: "Customize & Download", desc: "Choose a background color or keep it transparent, then download." },
];

export default function HomePage() {
  return (
    <>
      <section className="w-full bg-gradient-to-b from-beige-150 to-beige-50 border-b border-beige-200">
        <div className="max-w-4xl mx-auto px-4 py-16 sm:py-20 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-warm-900 tracking-tight mb-4">Free Background Remover</h1>
          <p className="text-lg sm:text-xl text-warm-600 max-w-2xl mx-auto mb-6">Remove image backgrounds instantly with AI. Free credits for new users.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-warm-500">
            <span className="flex items-center gap-1.5"><svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>3 Free Credits</span>
            <span className="flex items-center gap-1.5"><svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>No Upload Required</span>
            <span className="flex items-center gap-1.5"><svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Privacy-Safe</span>
          </div>
        </div>
      </section>

      <section className="w-full">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-6 sm:p-8">
            <BgRemover />
          </div>
        </div>
      </section>

      <section className="w-full bg-beige-100 border-y border-beige-200">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-warm-900 text-center mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((s) => (
              <div key={s.num} className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary text-white flex items-center justify-center text-xl font-bold">{s.num}</div>
                <h3 className="text-lg font-semibold text-warm-900 mb-2">{s.title}</h3>
                <p className="text-warm-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="w-full">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-warm-900 text-center mb-12">Why Choose Our Background Remover</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {features.map((f) => (
              <div key={f.title} className="flex gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-beige-200 flex items-center justify-center">
                  <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-warm-900 mb-1">{f.title}</h3>
                  <p className="text-warm-600">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}