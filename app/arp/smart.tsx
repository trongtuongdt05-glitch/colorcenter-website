import Link from "next/link";
import { clean } from "./routes";
export function Smart({
  href = "",
  ...props
}: React.ComponentPropsWithoutRef<"a">) {
  const url = clean(href);
  if (
    props.target ||
    props.download ||
    url.startsWith("/arp/document") ||
    !/^\/arp(?:[/?#]|$)/.test(url)
  )
    return <a {...props} href={url} />;
  return <Link {...props} href={url} prefetch={false} />;
}
