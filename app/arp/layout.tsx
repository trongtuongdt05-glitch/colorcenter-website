import { viewer, groupsFor } from "./session";
import { Menu } from "./nav";
import "./arp.css";
import "./v4.css";
import "./v5.css";
import "./v6.css";
import "./v7.css";
import "./v8.css";
import "./v9.css";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await viewer();
  if (!user) return children;
  return (
    <main className="arp shell">
      <aside>
        <Menu groups={groupsFor(user)} />
      </aside>
      <article>{children}</article>
    </main>
  );
}
