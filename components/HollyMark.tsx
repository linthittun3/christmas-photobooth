import { cn } from "@/lib/utils";

interface HollyMarkProps {
  className?: string;
}

/** A hand-drawn holly sprig used as the little brand mark. */
export default function HollyMark({ className }: HollyMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-7 w-7", className)}
      aria-hidden="true"
    >
      {/* Left leaf */}
      <path
        d="M18.5 21.5C15.2 14.9 9.2 11.8 3.8 12.9c.5 6 5.3 10.6 13.2 11.4"
        fill="#2F6D54"
      />
      <path d="M17.5 21.8C12.8 18.6 8.4 16 5.2 14.7" stroke="#D6B56D" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />
      {/* Right leaf */}
      <path
        d="M21.5 21.5c3.3-6.6 9.3-9.7 14.7-8.6-.5 6-5.3 10.6-13.2 11.4"
        fill="#3C8165"
      />
      <path d="M22.5 21.8c4.7-3.2 9.1-5.8 12.3-7.1" stroke="#D6B56D" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />
      {/* Top leaf */}
      <path
        d="M20 19.5c-2.4-5.4-1.6-10.8 1.7-14.6 4.2 3.6 5.1 9.2 1.4 15.4"
        fill="#387A5E"
      />
      <path d="M21.1 18.2c.1-4.1.7-8 1.6-11.4" stroke="#D6B56D" strokeOpacity=".55" strokeWidth="1" strokeLinecap="round" />
      {/* Bottom leaf */}
      <path
        d="M20 22.4c2.2 4.8 6.1 7.4 11 7.1-.5-4.6-4.1-8.2-10.4-9.1"
        fill="#245C46"
      />
      {/* Berries */}
      <circle cx="17.2" cy="25.4" r="3.1" fill="#C55454" />
      <circle cx="16.1" cy="24.3" r="1" fill="#F4B6B6" fillOpacity=".7" />
      <circle cx="23" cy="26" r="2.8" fill="#B94B4B" />
      <circle cx="22.1" cy="25" r=".9" fill="#F4B6B6" fillOpacity=".65" />
    </svg>
  );
}
