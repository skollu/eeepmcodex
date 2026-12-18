import { ImageResponse } from "next/og";

export const alt = "EEE Property Management in Greater Seattle";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "#1f4d3a", color: "white", width: "100%", height: "100%" }}>
      <div style={{ fontSize: 156, fontWeight: 700, color: "#c8a85b" }}>EEE</div>
      <div style={{ fontSize: 84, fontWeight: 700 }}>Property Management</div>
      <div style={{ marginTop: 40, borderTop: "3px solid #c8a85b", paddingTop: 32, fontSize: 38 }}>Serving rental property owners across Greater Seattle</div>
    </div>,
    size
  );
}
