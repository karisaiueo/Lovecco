import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../lib/db";
import { getSessionUserId } from "../../lib/session";
import { createAdminNotifications } from "../../lib/admin-notifications";

interface CheckoutItem {
  cartId?: string;
  id?: string;
  name?: string;
  price?: number;
  quantity?: number;
  readyForm?: Record<string, string>;
  cardMessage?: string;
  notes?: string;
  addOnPrice?: number;
}

interface DeliveryInfo {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
}

const SHIPPING_COST = 25000;
const VALID_PAYMENT_METHODS = ["qris", "cod"];

function generateOrderCode(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const suffix = randomUUID().replace(/-/g, "").slice(0, 4).toUpperCase();

  return `LVCC-${year}${month}${day}-${suffix}`;
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toStr(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

// POST /api/orders
// Membuat pesanan baru dari data checkout. Guest tetap bisa membuat
// pesanan (user_id nullable), tapi pesanan dari user yang login
// akan dihubungkan ke akunnya.
export async function POST(request: Request) {
  let connection;

  try {
    const body = await request.json();

    const delivery: DeliveryInfo = body.delivery ?? {};
    const items: CheckoutItem[] = Array.isArray(body.items) ? body.items : [];
    const paymentMethod = toStr(body.paymentMethod).toLowerCase();

    const fullName = toStr(delivery.fullName);
    const phone = toStr(delivery.phone);
    const address = toStr(delivery.address);
    const city = toStr(delivery.city);
    const postalCode = toStr(delivery.postalCode);

    if (!fullName || !phone || !address || !city || !postalCode) {
      return NextResponse.json(
        { message: "Data pengiriman belum lengkap." },
        { status: 400 }
      );
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { message: "Metode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { message: "Tidak ada item untuk dipesan." },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (!toStr(item.name) || toNumber(item.price) <= 0 || toNumber(item.quantity) <= 0) {
        return NextResponse.json(
          { message: "Ada item pesanan yang tidak valid." },
          { status: 400 }
        );
      }
    }

    const sessionUserId = await getSessionUserId();
    let userId: string | null = sessionUserId;

    // Kalau item membawa product id, pastikan produk masih ada & active.
    const productIds = items
      .map((item) => toStr(item.id))
      .filter((id): id is string => id.length > 0);

    const validProductIds = new Set<string>();

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(", ");
      const [rows] = await pool.query(
        `SELECT id FROM products WHERE id IN (${placeholders}) AND is_active = 1`,
        productIds
      );

      (rows as any[]).forEach((row) => validProductIds.add(row.id));
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // ==============================
    // VALIDASI STOK SEBELUM TRANSACTION
    // ==============================

    const stockChecks: Array<{ id: string; name: string; stock: number }> = [];

    if (productIds.length > 0) {
      const placeholders = productIds.map(() => "?").join(", ");
      const [stockRows] = await connection.query(
        `SELECT id, name, stock FROM products WHERE id IN (${placeholders})`,
        productIds
      );

      (stockRows as any[]).forEach((row) => {
        stockChecks.push({
          id: row.id,
          name: row.name,
          stock: Number(row.stock ?? 0),
        });
      });

      const shortage = items.find((item) => {
        const pid = toStr(item.id);
        if (!pid) return false;

        const row = stockChecks.find((s) => s.id === pid);
        if (!row) return true;

        return Math.floor(toNumber(item.quantity)) > row.stock;
      });

      if (shortage) {
        await connection.rollback();
        connection.release();
        connection = undefined;

        const row = stockChecks.find((s) => s.id === toStr(shortage.id));

        return NextResponse.json(
          {
            message: `Stok "${shortage.name}" tidak mencukupi${
              row ? ` (sisa ${row.stock} pcs)` : ""
            }. Kurangi jumlah pesanan atau hubungi admin.`,
          },
          { status: 400 }
        );
      }
    }

    let orderCode = generateOrderCode(new Date());

    // Pastikan order_code unik (regenerasi bila tabrakan).
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const [existing] = await connection.execute(
        `SELECT id FROM orders WHERE order_code = ? LIMIT 1`,
        [orderCode]
      );

      if ((existing as unknown[]).length === 0) break;

      orderCode = generateOrderCode(new Date());
    }

    const orderId = randomUUID();
    const now = new Date();

    let subtotal = 0;
    let cardTotal = 0;

    await connection.execute(
      `INSERT INTO orders (
        id, order_code, user_id, full_name, phone, address, city, postal_code,
        subtotal, card_total, shipping_cost, discount, total,
        notes, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderCode,
        userId,
        fullName,
        phone,
        address,
        city,
        postalCode,
        0,
        0,
        SHIPPING_COST,
        0,
        0,
        null,
        "pending",
        now,
        now,
      ]
    );

    for (const item of items) {
      const name = toStr(item.name);
      const unitPrice = toNumber(item.price);
      const quantity = Math.floor(toNumber(item.quantity));
      const addOnPrice = toNumber(item.addOnPrice);
      const rawReadyForm = item.readyForm ?? {};
      const readyForm = rawReadyForm as Record<string, unknown>;

      const itemSubtotal = unitPrice * quantity;
      subtotal += itemSubtotal;
      cardTotal += addOnPrice;

      const itemId = randomUUID();
      const productId = validProductIds.has(toStr(item.id))
        ? toStr(item.id)
        : null;

      await connection.execute(
        `INSERT INTO order_items (
          id, order_id, product_id, product_name, quantity, unit_price, subtotal, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [itemId, orderId, productId, name, quantity, unitPrice, itemSubtotal, now]
      );

      const cardEnabled = readyForm.card === "Gunakan Card" ? 1 : 0;
      const wrappingText = toStr(readyForm.wrapping).toLowerCase();
      const wrapping = wrappingText.includes("tanpa") ? 0 : 1;

      await connection.execute(
        `INSERT INTO order_item_customizations (
          id, order_item_id, size_name, size_quantity, size_price,
          flower_name, color_name, flower_price,
          card_enabled, card_message, card_price, wrapping, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          itemId,
          toStr(readyForm.size) || null,
          readyForm.quantity ? Math.floor(toNumber(readyForm.quantity)) : quantity,
          0,
          toStr(readyForm.flower) || null,
          toStr(readyForm.color) || null,
          0,
          cardEnabled,
          toStr(item.cardMessage) || null,
          addOnPrice,
          wrapping,
          toStr(item.notes) || null,
          now,
        ]
      );
    }

    const total = subtotal + cardTotal + SHIPPING_COST;

    await connection.execute(
      `UPDATE orders SET subtotal = ?, card_total = ?, total = ? WHERE id = ?`,
      [subtotal, cardTotal, total, orderId]
    );

    await connection.execute(
      `INSERT INTO payments (
        id, order_id, payment_method, payment_status, amount, transaction_id, paid_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        orderId,
        paymentMethod,
        "pending",
        total,
        null,
        null,
        now,
        now,
      ]
    );

    await connection.execute(
      `INSERT INTO order_status_history (id, order_id, status, description, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        orderId,
        "pending",
        "Pesanan diterima, menunggu diproses.",
        now,
      ]
    );

    // Kurangi stok produk yang dipesan.
    for (const item of items) {
      const pid = toStr(item.id);

      if (!validProductIds.has(pid)) continue;

      await connection.execute(
        `UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?`,
        [Math.floor(toNumber(item.quantity)), pid]
      );

      // Kurangi stok per size bila item memuat nama size (mis. Standard/Deluxe/Premium).
      const sizeName = toStr((item.readyForm as Record<string, unknown>)?.size);
      if (sizeName) {
        await connection.execute(
          `UPDATE product_sizes
           SET stock = GREATEST(stock - ?, 0), updated_at = NOW()
           WHERE product_id = ? AND name = ?`,
          [Math.floor(toNumber(item.quantity)), pid, sizeName]
        );
      }
    }

    await connection.commit();

    // Notifikasi untuk admin: ada pesanan baru.
    await createAdminNotifications(
      "order",
      "Pesanan Baru Masuk",
      `${fullName} membuat pesanan ${orderCode} (${items.length} item).`,
      orderId,
      "New Order Received",
      `${fullName} placed order ${orderCode} (${items.length} item(s)).`
    );

    // Notifikasi untuk pembeli (bila login): pesanan berhasil dibuat.
    if (userId) {
      try {
        await pool.execute(
          `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
           VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, ?)`,
          [
            randomUUID(),
            userId,
            "Pesanan Dibuat",
            "Order Created",
            `Pesanan ${orderCode} berhasil dibuat (${items.length} item). Status: Menunggu diproses.`,
            `Your order ${orderCode} has been placed (${items.length} item(s)). Status: Awaiting processing.`,
            orderId,
            now,
          ]
        );
      } catch {
        // Notifikasi opsional; jangan menggagalkan pesanan.
      }
    }

    return NextResponse.json(
      {
        message: "Pesanan berhasil dibuat.",
        data: { id: orderId, order_code: orderCode, status: "pending" },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan error rollback
      }
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal membuat pesanan." },
      { status: 500 }
    );
  } finally {
    if (connection) {
      try {
        connection.release();
      } catch {
        // abaikan
      }
    }
  }
}