import { PortfolioTabs } from "@/components/portfolio-tabs";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <h1 className="mb-3 font-[family-name:var(--font-display)] text-2xl font-bold text-lagoon-900 sm:text-3xl">Portefeuille</h1>
      <PortfolioTabs />
      {children}
    </>
  );
}
