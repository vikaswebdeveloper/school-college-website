// Only ever rendered for values that passed safeUrl (https only).
export default function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-brand underline">
      {children}
    </a>
  );
}
