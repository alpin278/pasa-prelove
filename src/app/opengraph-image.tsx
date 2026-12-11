import { ImageResponse } from "next/og";

export const alt =
  "Pasa Prelove — Marketplace Barang Preloved Kota Padang";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #237e88 0%, #3aa3ae 52%, #6ecccc 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                width: "76px",
                height: "76px",
                borderRadius: "22px",
                background: "rgba(255, 255, 255, 0.18)",
                border: "2px solid rgba(255, 255, 255, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="42"
                height="42"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 7h12l1 13H5L6 7z" />
                <path d="M9 7V6a3 3 0 0 1 6 0v1" />
                <path
                  d="M12 16.5s-3.5-2.1-3.5-4.3a2 2 0 0 1 3.5-1.3 2 2 0 0 1 3.5 1.3c0 2.2-3.5 4.3-3.5 4.3z"
                  fill="#ffffff"
                  stroke="none"
                />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "40px",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                }}
              >
                Pasa Prelove
              </span>
              <span
                style={{
                  fontSize: "20px",
                  color: "rgba(255, 255, 255, 0.88)",
                  fontWeight: 500,
                }}
              >
                pasaprelove.my.id
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.18)",
              border: "1px solid rgba(255, 255, 255, 0.35)",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Khusus Kota Padang
          </div>
        </div>

        {/* Main headline & tagline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
            }}
          >
            Jual Beli Barang Bekas Berkualitas di Kota Padang
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.4,
              color: "rgba(255, 255, 255, 0.92)",
              fontWeight: 500,
            }}
          >
            Marketplace barang preloved 11 kecamatan Padang. Cek langsung, COD
            aman, dan transaksi mudah via WhatsApp.
          </div>
        </div>

        {/* Bottom feature pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              display: "flex",
              padding: "12px 24px",
              borderRadius: "14px",
              background: "#ffffff",
              color: "#17323a",
              fontSize: "21px",
              fontWeight: 700,
            }}
          >
            Gratis Tanpa Biaya Admin
          </div>
          <div
            style={{
              display: "flex",
              padding: "12px 24px",
              borderRadius: "14px",
              background: "rgba(23, 50, 58, 0.28)",
              color: "#ffffff",
              fontSize: "21px",
              fontWeight: 600,
            }}
          >
            Chat Langsung WhatsApp
          </div>
          <div
            style={{
              display: "flex",
              padding: "12px 24px",
              borderRadius: "14px",
              background: "rgba(23, 50, 58, 0.28)",
              color: "#ffffff",
              fontSize: "21px",
              fontWeight: 600,
            }}
          >
            COD Kota Padang
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
