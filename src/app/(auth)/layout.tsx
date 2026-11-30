import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 justify-center mb-8">
          <Image
            src="/icons/icon-192.png"
            alt="Family Hub"
            width={40}
            height={40}
            className="w-10 h-10 rounded-xl shrink-0"
          />
          <span className="font-heading text-xl font-bold text-ink">Family Hub</span>
        </div>
        {children}
      </div>
    </div>
  );
}
