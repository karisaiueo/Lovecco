// =========================================================
// Laporan transaksi admin → PDF.
//
// Dipakai oleh halaman /admin/orders. Library PDF dimuat secara
// dinamis supaya tidak menambah bundle halaman lain.
//
// Catatan: laporan memakai data yang sedang tampil di halaman
// (sudah difilter status & pencarian), bukan hanya 10 baris
// yang terlihat pada halaman tabel saat ini.
// =========================================================

export interface TransactionReportOrder {
  order_code: string;
  full_name: string;
  phone: string;
  city: string;
  total: number;
  status: string;
  created_at: string;
  payment_method: string | null;
  shipping_cost: number;
  shipping_service_label: string | null;
  shipping_eta_label: string | null;
  shipping_distance_meters: number | null;
}

export interface TransactionReportOptions {
  orders: TransactionReportOrder[];
  lang: "id" | "en";
  /** Label filter status yang aktif, mis. "Semua Status". */
  statusLabel: string;
  /** Kata kunci pencarian yang aktif (kosong bila tidak ada). */
  searchTerm: string;
  /** Peta label status dari halaman agar istilahnya konsisten. */
  statusLabels: Record<string, string>;
}

const BRAND = "#5A121D";
const BRAND_SOFT = "#F5EFE0";
const BORDER = "#E8E2D5";
const TEXT = "#2a2a2a";
const MUTED = "#7a6b6b";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatRupiah(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${sign}Rp ${digits}`;
}

function parseDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatReportDate(value: string, withTime = false): string {
  const date = parseDate(value);
  if (!date) return "-";

  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTHS[date.getMonth()] ?? "";
  const year = date.getFullYear();
  const base = `${day} ${month} ${year}`;

  if (!withTime) return base;

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${base} ${hours}.${minutes}`;
}

function safeText(value: unknown): string {
  const text = String(value ?? "").trim();
  return text || "-";
}

function formatDistanceShort(value: number | null): string {
  if (value == null) return "-";
  if (value < 1000) return `${value} m`;
  const km = value / 1000;
  return `${km.toFixed(km >= 10 ? 0 : 1)} km`;
}

function buildFilename(prefix: string): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const time = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join("");

  return `${prefix}-${stamp}-${time}.pdf`;
}

export async function downloadTransactionReportPdf(
  options: TransactionReportOptions
): Promise<void> {
  const { orders, lang, statusLabel, searchTerm, statusLabels } = options;

  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const autoTable = autoTableModule.default;

  const copy =
    lang === "en"
      ? {
          brandTagline: "Boutique Florist",
          title: "Transaction Report",
          generated: "Generated",
          period: "Period",
          statusFilter: "Status filter",
          search: "Search",
          allTime: "All data",
          totalOrders: "Total Orders",
          transactionValue: "Transaction Value",
          cancelled: "Cancelled",
          average: "Average / Order",
          thNo: "No.",
          thCode: "Order ID",
          thCustomer: "Customer",
          thPhone: "Phone",
          thCity: "City",
          thDate: "Date",
          thPayment: "Payment",
          thShipping: "Shipping",
          thShippingCost: "Shipping Cost",
          thTotal: "Total",
          thStatus: "Status",
          footTotal: "TOTAL (excluding cancelled orders)",
          page: "Page",
          of: "of",
          filePrefix: "transaction-report",
        }
      : {
          brandTagline: "Butik Bunga",
          title: "Laporan Transaksi",
          generated: "Dibuat",
          period: "Periode",
          statusFilter: "Filter status",
          search: "Pencarian",
          allTime: "Seluruh data",
          totalOrders: "Total Pesanan",
          transactionValue: "Nilai Transaksi",
          cancelled: "Dibatalkan",
          average: "Rata-rata / Pesanan",
          thNo: "No.",
          thCode: "ID Pesanan",
          thCustomer: "Pembeli",
          thPhone: "Telepon",
          thCity: "Kota",
          thDate: "Tanggal",
          thPayment: "Pembayaran",
          thShipping: "Pengiriman",
          thShippingCost: "Ongkir",
          thTotal: "Total",
          thStatus: "Status",
          footTotal: "TOTAL (tanpa pesanan dibatalkan)",
          page: "Halaman",
          of: "dari",
          filePrefix: "laporan-transaksi",
        };

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 32;
  const contentWidth = pageWidth - margin * 2;

  const countedOrders = orders.filter((order) => order.status !== "cancelled");
  const cancelledCount = orders.length - countedOrders.length;
  const revenue = countedOrders.reduce(
    (sum, order) => sum + (Number(order.total) || 0),
    0
  );
  const average = countedOrders.length > 0 ? revenue / countedOrders.length : 0;

  const dates = orders
    .map((order) => parseDate(order.created_at))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  const periodLabel =
    dates.length > 0
      ? `${formatReportDate(dates[0].toISOString())} – ${formatReportDate(
          dates[dates.length - 1].toISOString()
        )}`
      : copy.allTime;

  // -----------------------------------------------------
  // KOP
  // -----------------------------------------------------
  doc.setFillColor(BRAND);
  doc.rect(0, 0, pageWidth, 66, "F");

  doc.setTextColor("#FFFBEF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("LOVECCO", margin, 30);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`${copy.brandTagline} • ${copy.title}`, margin, 46);

  doc.setFontSize(8.5);
  doc.text(
    `${copy.generated}: ${formatReportDate(new Date().toISOString(), true)}`,
    pageWidth - margin,
    30,
    { align: "right" }
  );
  doc.setTextColor("#F0DCC8");
  doc.text(periodLabel, pageWidth - margin, 46, { align: "right" });

  // -----------------------------------------------------
  // RINGKASAN
  // -----------------------------------------------------
  const summary = [
    { label: copy.totalOrders, value: String(orders.length) },
    { label: copy.transactionValue, value: formatRupiah(revenue) },
    { label: copy.cancelled, value: String(cancelledCount) },
    { label: copy.average, value: formatRupiah(average) },
  ];

  const boxGap = 10;
  const boxWidth = (contentWidth - boxGap * (summary.length - 1)) / summary.length;
  const boxTop = 84;
  const boxHeight = 50;

  summary.forEach((box, index) => {
    const x = margin + index * (boxWidth + boxGap);

    doc.setFillColor(BRAND_SOFT);
    doc.setDrawColor(BORDER);
    doc.setLineWidth(0.6);
    doc.roundedRect(x, boxTop, boxWidth, boxHeight, 6, 6, "FD");

    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(box.label.toUpperCase(), x + 10, boxTop + 17);

    doc.setTextColor(BRAND);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.text(box.value, x + 10, boxTop + 37);
  });

  // -----------------------------------------------------
  // INFO FILTER
  // -----------------------------------------------------
  const infoLine = [
    `${copy.statusFilter}: ${statusLabel}`,
    `${copy.search}: ${searchTerm ? searchTerm : "—"}`,
    `${copy.totalOrders}: ${orders.length}`,
  ].join("     •     ");

  doc.setTextColor(MUTED);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(infoLine, margin, boxTop + boxHeight + 20);

  // -----------------------------------------------------
  // TABEL
  // -----------------------------------------------------
  const body = orders.map((order, index) => [
    String(index + 1),
    safeText(order.order_code),
    safeText(order.full_name),
    safeText(order.phone),
    safeText(order.city),
    formatReportDate(order.created_at, true),
    safeText(order.payment_method).toUpperCase(),
    `${safeText(order.shipping_service_label)}${
      order.shipping_eta_label ? `\n${order.shipping_eta_label}` : ""
    }${
      order.shipping_distance_meters != null
        ? `\n${formatDistanceShort(order.shipping_distance_meters)}`
        : ""
    }`,
    formatRupiah(order.shipping_cost),
    formatRupiah(order.total),
    statusLabels[order.status] ?? safeText(order.status),
  ]);

  const footRow = [
    {
      content: copy.footTotal,
      colSpan: 9,
      styles: { halign: "right" as const },
    },
    formatRupiah(revenue),
    `${countedOrders.length} ${lang === "en" ? "orders" : "pesanan"}`,
  ];

  autoTable(doc, {
    startY: boxTop + boxHeight + 34,
    head: [
      [
        copy.thNo,
        copy.thCode,
        copy.thCustomer,
        copy.thPhone,
        copy.thCity,
        copy.thDate,
        copy.thPayment,
        copy.thShipping,
        copy.thShippingCost,
        copy.thTotal,
        copy.thStatus,
      ],
    ],
    body,
    foot: orders.length > 0 ? [footRow] : undefined,
    theme: "grid",
    showHead: "everyPage",
    margin: { left: margin, right: margin, bottom: 48 },
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 5,
      textColor: TEXT,
      lineColor: BORDER,
      lineWidth: 0.5,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: BRAND,
      textColor: "#FFFBEF",
      fontStyle: "bold",
      fontSize: 7.5,
      lineColor: BRAND,
    },
    footStyles: {
      fillColor: BRAND_SOFT,
      textColor: BRAND,
      fontStyle: "bold",
      fontSize: 7.5,
      lineColor: BORDER,
    },
    alternateRowStyles: {
      fillColor: "#FBF7EC",
    },
    columnStyles: {
      0: { cellWidth: 20, halign: "center" },
      1: { cellWidth: 74 },
      2: { cellWidth: 90 },
      3: { cellWidth: 68 },
      4: { cellWidth: 62 },
      5: { cellWidth: 86 },
      6: { cellWidth: 54 },
      7: { cellWidth: 108 },
      8: { cellWidth: 62, halign: "right" },
      9: { cellWidth: 72, halign: "right" },
      10: { cellWidth: 81.8 },
    },
    didParseCell: (data) => {
      // Baris pesanan yang dibatalkan diberi teks merah agar mudah
      // dibedakan saat laporan dicetak.
      if (data.section === "body" && orders[data.row.index]?.status === "cancelled") {
        data.cell.styles.textColor = "#B91C1C";
      }
    },
  });

  // -----------------------------------------------------
  // FOOTER SETIAP HALAMAN
  // -----------------------------------------------------
  const pageCount = doc.getNumberOfPages();

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(BORDER);
    doc.setLineWidth(0.6);
    doc.line(margin, pageHeight - 32, pageWidth - margin, pageHeight - 32);

    doc.setTextColor(MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(`LOVECCO • ${copy.title}`, margin, pageHeight - 20);
    doc.text(
      `${copy.page} ${page} ${copy.of} ${pageCount}`,
      pageWidth - margin,
      pageHeight - 20,
      { align: "right" }
    );
  }

  doc.setProperties({
    title: `${copy.title} — LOVECCO`,
    subject: `${copy.title} ${periodLabel}`,
    author: "LOVECCO",
    creator: "LOVECCO Admin",
  });

  doc.save(buildFilename(copy.filePrefix));
}
