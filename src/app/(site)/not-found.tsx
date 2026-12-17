import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap section">
      <div className="empty">
        <h1 style={{ fontSize: "var(--step-3)", fontStyle: "italic" }}>Esta página saiu da arara</h1>
        <p>Talvez a peça tenha sido vendida ou o endereço mudou.</p>
        <Link href="/pecas" className="btn">
          Ver as peças
        </Link>
      </div>
    </div>
  );
}
