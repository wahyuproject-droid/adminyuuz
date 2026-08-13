import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validation";

const safeFile = (file: File) => file.size <= 4 * 1024 * 1024 && ["image/jpeg", "image/png", "image/webp"].includes(file.type);
const variantSchema = z.object({ name: z.string().min(1).max(100), sku: z.string().regex(/^[A-Z0-9_-]{2,60}$/), price: z.number().min(0).nullable(), discountPrice: z.number().min(0).nullable(), activeDays: z.number().int().min(1).nullable() });

function parseVariants(value: FormDataEntryValue | null) {
  const lines = String(value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > 30) return null;
  const parsed = lines.map((line) => {
    const [name, rawSku, rawPrice, rawDiscount, rawDays] = line.split("|").map((part) => part.trim());
    return variantSchema.safeParse({ name, sku: rawSku?.toUpperCase(), price: rawPrice ? Number(rawPrice) : null, discountPrice: rawDiscount ? Number(rawDiscount) : null, activeDays: rawDays ? Number(rawDays) : null });
  });
  if (parsed.some((item) => !item.success)) return null;
  const variants = parsed.map((item) => item.data!);
  return new Set(variants.map((item) => item.sku)).size === variants.length ? variants : null;
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  const form = await request.formData();
  const action = String(form.get("action") || "save");
  const db = createAdminClient();

  if (action === "delete") {
    const id = String(form.get("id") || "");
    const { error } = await db.from("products").update({ is_active: false, deleted_at: new Date().toISOString() }).eq("id", id);
    if (error) return NextResponse.json({ error: "Produk belum dapat dinonaktifkan." }, { status: 400 });
    await db.from("admin_activity_logs").insert({ admin_id: admin.id, action: "PRODUCT_SOFT_DELETE", entity_type: "product", entity_id: id });
    return NextResponse.json({ saved: true });
  }

  if (action === "duplicate") {
    const id = String(form.get("id") || "");
    const { data: source } = await db.from("products").select("*").eq("id", id).single();
    if (!source) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    const slug = `${source.slug}-copy-${Date.now().toString().slice(-6)}`;
    const { error } = await db.from("products").insert({ category_id: source.category_id, name: `${source.name} Salinan`, slug, description: source.description, image_url: source.image_url, price: source.price, discount_price: source.discount_price, low_stock_threshold: source.low_stock_threshold, active_days: source.active_days, is_active: false });
    if (error) return NextResponse.json({ error: "Produk belum dapat diduplikasi." }, { status: 400 });
    await db.from("admin_activity_logs").insert({ admin_id: admin.id, action: "PRODUCT_DUPLICATE", entity_type: "product", entity_id: id });
    return NextResponse.json({ saved: true });
  }

  const parsed = productSchema.safeParse({
    id: form.get("id") || undefined,
    expectedUpdatedAt: form.get("expectedUpdatedAt") || undefined,
    name: form.get("name"), slug: form.get("slug"), description: form.get("description"),
    categoryId: form.get("categoryId") || null, price: form.get("price"),
    discountPrice: form.get("discountPrice") || "", lowStockThreshold: form.get("lowStockThreshold"),
    activeDays: form.get("activeDays") || "", isActive: form.get("isActive") === "true",
  });
  if (!parsed.success) return NextResponse.json({ error: "Form produk tidak valid.", issues: parsed.error.flatten() }, { status: 400 });
  const variants = parseVariants(form.get("variants"));
  if (!variants) return NextResponse.json({ error: "Format variasi tidak valid atau SKU duplikat." }, { status: 400 });

  let imageUrl = String(form.get("currentImage") || "") || null;
  const file = form.get("image");
  if (file instanceof File && file.size) {
    if (!safeFile(file)) return NextResponse.json({ error: "Gambar harus JPG, PNG, atau WebP maksimal 4 MB." }, { status: 400 });
    const extension = file.type.split("/")[1];
    const path = `${crypto.randomUUID()}.${extension}`;
    const { error } = await db.storage.from("product-images").upload(path, file, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: "Gambar belum dapat diunggah." }, { status: 400 });
    imageUrl = db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  }

  const payload = {
    name: parsed.data.name, slug: parsed.data.slug, description: parsed.data.description,
    category_id: parsed.data.categoryId || null, price: parsed.data.price,
    discount_price: parsed.data.discountPrice === "" ? null : parsed.data.discountPrice,
    low_stock_threshold: parsed.data.lowStockThreshold,
    active_days: parsed.data.activeDays === "" ? null : parsed.data.activeDays,
    is_active: parsed.data.isActive, image_url: imageUrl,
  };

  let productId: string;
  if (parsed.data.id) {
    const { data, error } = await db.from("products").update(payload).eq("id", parsed.data.id).eq("updated_at", parsed.data.expectedUpdatedAt!).select("id").maybeSingle();
    if (error) return NextResponse.json({ error: "Produk belum dapat disimpan. Pastikan slug unik." }, { status: 400 });
    if (!data) return NextResponse.json({ error: "Produk telah diubah admin lain. Muat ulang sebelum menyimpan." }, { status: 409 });
    productId = data.id;
  } else {
    const { data, error } = await db.from("products").insert(payload).select("id").single();
    if (error) return NextResponse.json({ error: "Produk belum dapat disimpan. Pastikan slug unik." }, { status: 400 });
    productId = data.id;
  }

  const { data: existing } = await db.from("product_variants").select("id,sku").eq("product_id", productId).is("deleted_at", null);
  const submittedSkus = new Set(variants.map((variant) => variant.sku));
  for (const old of existing ?? []) if (!submittedSkus.has(old.sku)) await db.from("product_variants").update({ is_active: false, deleted_at: new Date().toISOString() }).eq("id", old.id);
  for (const variant of variants) {
    const old = (existing ?? []).find((item) => item.sku === variant.sku);
    const variantPayload = { product_id: productId, name: variant.name, sku: variant.sku, price: variant.price, discount_price: variant.discountPrice, active_days: variant.activeDays, is_active: true, deleted_at: null };
    const result = old ? await db.from("product_variants").update(variantPayload).eq("id", old.id) : await db.from("product_variants").insert(variantPayload);
    if (result.error) return NextResponse.json({ error: `Variasi ${variant.sku} belum dapat disimpan. Pastikan SKU unik.` }, { status: 409 });
  }

  await db.from("admin_activity_logs").insert({ admin_id: admin.id, action: parsed.data.id ? "PRODUCT_UPDATE" : "PRODUCT_CREATE", entity_type: "product", entity_id: productId, metadata: { slug: parsed.data.slug, variants: variants.length } });
  return NextResponse.json({ saved: true });
}
