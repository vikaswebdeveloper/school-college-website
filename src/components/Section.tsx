export default function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`mx-auto max-w-7xl px-4 py-10 md:py-14 ${className}`}>{children}</section>;
}
