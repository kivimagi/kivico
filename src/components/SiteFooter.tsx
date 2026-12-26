import { site } from "@config/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>{site.copy.footerNote}</p>
        <p>{site.supportEmail}</p>
      </div>
    </footer>
  );
}
