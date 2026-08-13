"use client";

import { Copy, PackagePlus, PenLine, Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { rupiah } from "@/lib/format";
import type { Product } from "@/types/database";

type Category = { id: string; name: string };
type Modal = { type: "product"; product?: Product } | { type: "stock"; product: Product } | null;

export function ProductManager({ products, categories }: { products: Product[]; categories: Category[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const filtered = useMemo(() => products.filter((product) => (status === "all" || String(product.is_active) === status) && `${product.name} ${product.slug}`.toLowerCase().includes(query.toLowerCase())), [products, query, status]);

  async function simple(action: "delete" | "duplicate", id: string) {
    if (action === "delete" && !confirm("Nonaktifkan produk ini? Riwayat transaksi tetap dipertahankan.")) return;
    setBusy(true);
    const form = new FormData();
    form.set("action", action); form.set("id", id);
    const response = await fetch("/api/admin/products", { method: "POST", body: form });
    const body = await response.json();
    setMessage(response.ok ? "Perubahan berhasil disimpan." : body.error);
    setBusy(false);
    if (response.ok) router.refresh();
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const form = new FormData(event.currentTarget); form.set("action", "save");
    const response = await fetch("/api/admin/products", { method: "POST", body: form });
    const body = await response.json();
    setMessage(response.ok ? "Produk berhasil disimpan." : body.error);
    setBusy(false);
    if (response.ok) { setModal(null); router.refresh(); }
  }

  async function saveStock(event: React.FormEvent<HTMLFormElement>, product: Product) {
    event.preventDefault(); setBusy(true);
    const entries = String(new FormData(event.currentTarget).get("entries") || "").split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    const response = await fetch("/api/admin/stock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId: product.id, entries }) });
    const body = await response.json();
    setMessage(response.ok ? `${body.inserted} stok ditambahkan, ${body.skipped} dilewati.` : body.error);
    setBusy(false);
    if (response.ok) { setModal(null); router.refresh(); }
  }

  return <>
    <div className="table-toolbar">
      <label><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau slug" /></label>
      <select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Semua status</option><option value="true">Aktif</option><option value="false">Nonaktif</option></select>
      <button className="admin-button primary" onClick={() => setModal({ type: "product" })}><Plus />TAMBAH PRODUK</button>
    </div>
    {message && <p className="inline-message" role="status">{message}</p>}
    <div className="panel table-card"><div className="table-scroll"><table>
      <thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Terjual</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{filtered.map((product) => <tr key={product.id}>
        <td><div className="product-cell"><b>{product.name.slice(0, 2).toUpperCase()}</b><span><strong>{product.name}</strong><small>{product.slug}</small></span></div></td>
        <td>{product.category?.name || "Tanpa kategori"}</td><td>{rupiah(Number(product.discount_price ?? product.price))}</td>
        <td><span className={product.stock_count <= product.low_stock_threshold ? "low-stock" : ""}>{product.stock_count}</span></td><td>{product.sold_count}</td>
        <td><span className={`status ${product.is_active ? "paid" : "cancelled"}`}>{product.is_active ? "AKTIF" : "NONAKTIF"}</span></td>
        <td><div className="row-actions">
          <button onClick={() => setModal({ type: "product", product })} aria-label={`Edit ${product.name}`}><PenLine /></button>
          <button onClick={() => setModal({ type: "stock", product })} aria-label={`Tambah stok ${product.name}`}><PackagePlus /></button>
          <button onClick={() => void simple("duplicate", product.id)} aria-label={`Duplikasi ${product.name}`}><Copy /></button>
          <button onClick={() => void simple("delete", product.id)} aria-label={`Nonaktifkan ${product.name}`}><Trash2 /></button>
        </div></td>
      </tr>)}</tbody>
    </table>{!filtered.length && <div className="table-empty">Tidak ada produk yang sesuai filter.</div>}</div></div>

    {modal?.type === "product" && <div className="modal-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
      <form className="admin-modal product-modal" onSubmit={saveProduct}>
        <div className="modal-head"><div><h2>{modal.product ? "Edit produk" : "Tambah produk"}</h2><p>Atur informasi, harga, gambar, dan status.</p></div><button type="button" onClick={() => setModal(null)} aria-label="Tutup"><X /></button></div>
        <input type="hidden" name="id" value={modal.product?.id || ""} />
        <input type="hidden" name="expectedUpdatedAt" value={modal.product?.updated_at || ""} />
        <input type="hidden" name="currentImage" value={modal.product?.image_url || ""} />
        <div className="form-grid">
          <label><span>Nama produk</span><input name="name" defaultValue={modal.product?.name} minLength={2} required /></label>
          <label><span>Slug</span><input name="slug" defaultValue={modal.product?.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></label>
          <label className="full"><span>Deskripsi</span><textarea name="description" defaultValue={modal.product?.description} minLength={10} required /></label>
          <label><span>Kategori</span><select name="categoryId" defaultValue={modal.product?.category_id || ""}><option value="">Tanpa kategori</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label><span>Gambar JPG/PNG/WebP</span><input name="image" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <label><span>Harga</span><input name="price" type="number" min="0" defaultValue={modal.product?.price || 0} required /></label>
          <label><span>Harga diskon</span><input name="discountPrice" type="number" min="0" defaultValue={modal.product?.discount_price ?? ""} /></label>
          <label><span>Batas stok menipis</span><input name="lowStockThreshold" type="number" min="0" defaultValue={modal.product?.low_stock_threshold ?? 5} required /></label>
          <label><span>Masa aktif hari</span><input name="activeDays" type="number" min="1" /></label>
          <label className="full"><span>Variasi atau paket</span><textarea name="variants" defaultValue={modal.product?.variants?.filter((variant) => variant.is_active).map((variant) => `${variant.name}|${variant.sku}|${variant.price ?? ""}|${variant.discount_price ?? ""}|${variant.active_days ?? ""}`).join("\n")} placeholder={"Nama|SKU|Harga|Diskon|Hari\nPaket 1 Bulan|CANVA-1M|129000|99000|30"} /></label>
          <label className="check-field"><input name="isActive" value="true" type="checkbox" defaultChecked={modal.product?.is_active ?? true} /><span>Produk aktif dan dapat dibeli</span></label>
        </div>
        <div className="modal-actions"><button type="button" className="admin-button secondary" onClick={() => setModal(null)}>BATAL</button><button className="admin-button primary" disabled={busy}>{busy ? "MENYIMPAN..." : "SIMPAN PRODUK"}</button></div>
      </form>
    </div>}

    {modal?.type === "stock" && <div className="modal-layer"><form className="admin-modal" onSubmit={(event) => void saveStock(event, modal.product)}>
      <div className="modal-head"><div><h2>Tambah stok digital</h2><p>{modal.product.name}. Satu kode atau akun per baris.</p></div><button type="button" onClick={() => setModal(null)} aria-label="Tutup"><X /></button></div>
      <label className="stock-input"><span>Data rahasia</span><textarea name="entries" rows={10} required placeholder={"LICENSE-KEY-001\nemail:password:pin"} /></label>
      <p className="form-hint">Data dienkripsi AES-256 di database dan duplikat akan dilewati.</p>
      <div className="modal-actions"><button type="button" className="admin-button secondary" onClick={() => setModal(null)}>BATAL</button><button className="admin-button primary" disabled={busy}>IMPOR STOK</button></div>
    </form></div>}
  </>;
}
